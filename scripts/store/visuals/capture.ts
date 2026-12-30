/**
 * @file Headless captures of the real extension UI from an unpacked release build.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { chromium, type BrowserContext, type Page } from '@playwright/test';

import { VIEWS } from './templates';

declare const chrome: { storage: { sync: { set: (items: object) => Promise<void> } } };

// Frozen clock: the deadline on the slides stays the same on every run.
const NOW = new Date(2027, 0, 12, 10, 0, 0).getTime();
// Focus rings and switches animate, so they are captured in their final state.
const SHOT = { animations: 'disabled', caret: 'hide' } as const;
// Distance between the top of the site list and the top of the viewport, in page pixels.
const LIST_TOP = 15;
// Room left under the open duration list for its border, in page pixels.
const PICKER_GAP = 12;

const SITES = {
    'website:social.example': { hostname: 'social.example', enabled: true, position: 0 },
    'website:video.example': {
        hostname: 'video.example',
        enabled: true,
        position: 1,
        blockedUntil: NOW + 60 * 60_000,
    },
    'website:news.example': { hostname: 'news.example', enabled: false, position: 2 },
    'website:games.example': { hostname: 'games.example', enabled: true, position: 3 },
};

// Lets the page draw the duration list itself.
const OPEN_SELECT_STYLE = `
#block-duration, #block-duration::picker(select) { appearance: base-select; }
#block-duration { white-space: nowrap; overflow: clip; overflow-clip-margin: content-box; }
#block-duration::picker-icon { display: none; }
#block-duration::picker(select) { margin-top: 4px; padding: 5px; border: 1px solid #c9cdd3;
    border-radius: 8px; background: #fff; box-shadow: 0 8px 28px rgba(16,25,46,.22); }
#block-duration option { padding: 6px 10px; border-radius: 5px; min-height: 0; }
#block-duration option:checked { background: #0d6efd; color: #fff; }
#block-duration option::checkmark { width: 14px; }`;

/**
 * PNG captures of one locale, keyed by view.
 */
export type Shots = Record<keyof typeof VIEWS, Buffer>;

/**
 * An extension page in its own browser profile.
 */
interface Session {
    /**
     * Profile that has the extension loaded.
     */
    context: BrowserContext;

    /**
     * Blank tab to drive.
     */
    page: Page;

    /**
     * Origin of the extension pages.
     */
    origin: string;
}

/**
 * Rejects a layout where a long translation pushes the subject of a slide out of the frame.
 *
 * @param page - Page that is about to be captured.
 * @param selector - Element that must be fully visible.
 *
 * @throws If any side of the element is outside the viewport.
 */
const expectInFrame = async (page: Page, selector: string): Promise<void> => {
    const overflow = await page.locator(selector).evaluate((element) => {
        const box = element.getBoundingClientRect();
        return Math.max(box.bottom - window.innerHeight, box.right - window.innerWidth, -box.left, -box.top);
    });
    if (overflow > 0) {
        throw new Error(`${selector} overflows the frame by ${Math.round(overflow)}px`);
    }
};

/**
 * Starts a profile with the extension loaded and the clock frozen.
 *
 * @param workDirectory - Directory for the browser profile.
 * @param extension - Directory of the extension to load.
 * @param view - View whose size and zoom the viewport takes.
 *
 * @returns The profile, a blank tab and the extension origin.
 */
const open = async (workDirectory: string, extension: string, view: keyof typeof VIEWS): Promise<Session> => {
    const { width, height, zoom } = VIEWS[view];
    const context = await chromium.launchPersistentContext(path.join(workDirectory, `profile-${view}`), {
        channel: 'chromium',
        headless: true,
        viewport: { width: Math.round(width / zoom), height: Math.round(height / zoom) },
        deviceScaleFactor: zoom,
        args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    });
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    const page = await context.newPage();
    await page.clock.setFixedTime(NOW);
    return { context, page, origin: `chrome-extension://${new URL(worker.url()).host}` };
};

/**
 * Opens the settings page with the given blocklist in storage.
 *
 * @param session - Profile to drive.
 * @param sites - Storage records to seed.
 */
const openOptions = async (session: Session, sites: object): Promise<void> => {
    const { page, origin } = session;
    await page.goto(`${origin}/options.html`);
    await page.evaluate((items) => chrome.storage.sync.set(items), sites);
    await page.reload();
    await page.locator('.list-group, p.text-muted').last().waitFor();
};

/**
 * Blocks a site and navigates to it, so the extension itself redirects to its blocked page.
 *
 * @param session - Profile to drive.
 *
 * @returns The blocked page.
 */
const captureBlocked = async (session: Session): Promise<Buffer> => {
    const { context, page, origin } = session;
    await context.route('**/*social.example/**', (route) => {
        return route.fulfill({ contentType: 'text/html', body: 'social' });
    });
    await page.goto(`${origin}/options.html`);
    await page.locator('#new-website').fill('social.example');
    await page.locator('button[type=submit]').click();
    await page.locator('.list-group-item').waitFor();
    const tab = await context.newPage();
    // The redirect aborts the original navigation, which rejects `goto`.
    await tab.goto('https://social.example/').catch(() => {});
    await tab.waitForURL('**/blocked.html');
    await tab.locator('h1').waitFor();
    await expectInFrame(tab, 'button');
    return tab.screenshot(SHOT);
};

/**
 * Fills the add form and opens the duration list. Native select menus are OS windows and never appear
 * in screenshots, so `base-select` draws the same options inside the page.
 *
 * @param session - Profile to drive.
 *
 * @returns The add form with the open list.
 */
const captureTimer = async (session: Session): Promise<Buffer> => {
    const { page } = session;
    await openOptions(session, {});
    await page.locator('#new-website').fill('video.example');
    await page.locator('#block-duration').selectOption('custom');
    await page.locator('#custom-minutes').fill('45');
    await page.addStyleTag({ content: OPEN_SELECT_STYLE });
    await page.locator('#block-duration').click();
    await page.waitForTimeout(300);
    await page.mouse.move(2, 2);
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    // A wrapped field label pushes the list down, so the page scrolls up to keep the whole list visible.
    const lastOption = page.locator('#block-duration option:last-child');
    await lastOption.evaluate((option, gap) => {
        const overflow = option.getBoundingClientRect().bottom + gap - window.innerHeight;
        if (overflow > 0) {
            document.body.style.minHeight = '2000px';
            window.scrollBy({ top: overflow, behavior: 'instant' });
        }
    }, PICKER_GAP);
    await expectInFrame(page, '#block-duration option:last-child');
    return page.screenshot(SHOT);
};

/**
 * Shows enabled, timed, disabled and edited entries of the site list.
 *
 * @param session - Profile to drive.
 *
 * @returns The site list.
 */
const captureList = async (session: Session): Promise<Buffer> => {
    const { page } = session;
    await openOptions(session, SITES);
    await page.locator('.list-group-item').nth(3).locator('.btn-outline-primary').click();
    await page.locator('.website-input').waitFor();
    await page.locator('.list-group').evaluate((list, top) => {
        document.body.style.minHeight = '2000px';
        window.scrollTo({ top: list.getBoundingClientRect().top + window.scrollY - top, behavior: 'instant' });
    }, LIST_TOP);
    await expectInFrame(page, '.list-group');
    return page.screenshot(SHOT);
};

/**
 * Captures every view of one locale.
 *
 * Chrome picks extension messages by the OS language, so the requested catalog becomes the only one in a
 * throwaway copy of the build. The UI code stays untouched.
 *
 * @param extension - Directory of the unpacked release build.
 * @param locale - Folder name in `_locales`, e.g. `pt_BR`.
 *
 * @returns The captured views.
 *
 * @throws If a view cannot be captured or does not fit its frame.
 */
export const capture = async (extension: string, locale: string): Promise<Shots> => {
    const workDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-shots-'));
    const copy = path.join(workDirectory, 'extension');
    fs.cpSync(extension, copy, { recursive: true });
    fs.rmSync(path.join(copy, '_locales'), { recursive: true });
    fs.cpSync(path.join(extension, '_locales', locale), path.join(copy, '_locales', 'en'), { recursive: true });

    const run = async (view: keyof typeof VIEWS, shoot: (session: Session) => Promise<Buffer>) => {
        const session = await open(workDirectory, copy, view);
        try {
            return await shoot(session);
        } finally {
            await session.context.close();
        }
    };

    try {
        const [blocked, timer, list] = await Promise.all([
            run('blocked', captureBlocked),
            run('timer', captureTimer),
            run('list', captureList),
        ]);
        return { blocked, timer, list };
    } finally {
        fs.rmSync(workDirectory, { recursive: true, force: true });
    }
};
