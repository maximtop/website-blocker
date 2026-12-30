/**
 * @file Renders the Chrome Web Store screenshots and promo images. Usage: docs/store/STORE_VISUALS.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { chromium, type Browser } from '@playwright/test';

import { LOCALES } from '../../i18n/catalogs';

import captions from './captions.json';
import { capture } from './capture';
import {
    CAPTION,
    marquee,
    sheet,
    slide,
    tile,
    type SheetRow,
} from './templates';

// Upload order in the Developer Dashboard.
const SLIDES = [
    { view: 'blocked', file: '1-blocked-page.png' },
    { view: 'timer', file: '2-timed-blocking.png' },
    { view: 'list', file: '3-site-list.png' },
] as const;

/**
 * Embeds a PNG into a layout.
 *
 * @param png - Image bytes.
 *
 * @returns The data URI.
 */
const dataUri = (png: Buffer): string => {
    return `data:image/png;base64,${png.toString('base64')}`;
};

/**
 * Writes a PNG, creating its directory.
 *
 * @param file - Target path.
 * @param png - Image bytes.
 */
const save = (file: string, png: Buffer): void => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, png);
};

/**
 * Screenshots a layout of a fixed size.
 *
 * @param browser - Browser that renders the layout.
 * @param html - Document to render.
 * @param width - Image width in pixels.
 * @param height - Image height in pixels.
 *
 * @returns The image.
 */
const render = async (browser: Browser, html: string, width: number, height: number): Promise<Buffer> => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(html, { waitUntil: 'load' });
    const png = await page.screenshot();
    await page.close();
    return png;
};

/**
 * Renders one slide and checks that its caption is fully inside the band.
 *
 * @param browser - Browser that renders the layout.
 * @param html - Slide document.
 *
 * @returns The slide and the caption font size that fitted.
 *
 * @throws If the caption is still wider than its space at the smallest size.
 */
const renderSlide = async (browser: Browser, html: string): Promise<{ png: Buffer; size: number }> => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.setContent(html, { waitUntil: 'load' });
    const { width, size } = await page.locator('.cap').evaluate((caption) => {
        return {
            width: caption.getBoundingClientRect().width,
            size: Number.parseFloat(getComputedStyle(caption).fontSize),
        };
    });
    if (width > CAPTION.maxWidth) {
        throw new Error(`Caption is ${Math.round(width)}px wide at ${size}px, the limit is ${CAPTION.maxWidth}px`);
    }
    const png = await page.screenshot();
    await page.close();
    return { png, size };
};

/**
 * Screenshots the preview sheet with all its locales.
 *
 * @param browser - Browser that renders the layout.
 * @param file - Target path.
 * @param rows - Slides of each locale.
 */
const renderSheet = async (browser: Browser, file: string, rows: SheetRow[]): Promise<void> => {
    const page = await browser.newPage({ viewport: { width: 2240, height: 800 } });
    await page.setContent(sheet(rows), { waitUntil: 'load' });
    save(file, await page.screenshot({ fullPage: true }));
    await page.close();
};

/**
 * Builds every asset and reports all locales that failed together.
 *
 * @throws If the extension path is missing or a locale cannot be rendered.
 */
const main = async (): Promise<void> => {
    const { values } = parseArgs({
        options: {
            ext: { type: 'string' },
            out: { type: 'string', default: path.resolve(__dirname, '../../../docs/store/assets') },
            locales: { type: 'string', default: LOCALES.join(',') },
            sheet: { type: 'string' },
        },
    });
    if (!values.ext) {
        throw new Error('Pass the unpacked release build with --ext <directory>');
    }
    const extension = path.resolve(values.ext);
    const locales = values.locales.split(',') as (typeof LOCALES[number])[];
    const icon = dataUri(fs.readFileSync(path.join(extension, 'assets/icons/icon-128.png')));
    const browser = await chromium.launch({ channel: 'chromium', headless: true });
    const rows: SheetRow[] = [];
    const failures: string[] = [];
    try {
        for (const locale of locales) {
            try {
                const messagesFile = path.join(extension, '_locales', locale, 'messages.json');
                const messages = JSON.parse(fs.readFileSync(messagesFile, 'utf8')) as {
                    catalogLocale: { message: string };
                    extensionName: { message: string };
                };
                const shots = await capture(extension, locale);
                const slides: string[] = [];
                const sizes: number[] = [];
                for (const { view, file } of SLIDES) {
                    const { png, size } = await renderSlide(browser, slide({
                        caption: captions[locale][view],
                        name: messages.extensionName.message,
                        shot: dataUri(shots[view]),
                        icon,
                        language: messages.catalogLocale.message,
                    }));
                    save(path.join(values.out, 'screenshots', locale, file), png);
                    // The Global slot of the Dashboard takes the English set.
                    if (locale === 'en') {
                        save(path.join(values.out, 'screenshots/global', file), png);
                    }
                    slides.push(dataUri(png));
                    sizes.push(size);
                }
                rows.push({ locale, slides });
                process.stdout.write(`${locale}: captions at ${sizes.join(', ')}px\n`);
            } catch (error) {
                failures.push(`${locale}: ${error instanceof Error ? error.message : String(error)}`);
            }
        }
        if (failures.length > 0) {
            throw new Error(failures.join('\n'));
        }
        save(path.join(values.out, 'small-promo-tile-440x280.png'), await render(browser, tile(), 440, 280));
        save(path.join(values.out, 'marquee-1400x560.png'), await render(browser, marquee(), 1400, 560));
        if (values.sheet) {
            await renderSheet(browser, path.resolve(values.sheet), rows);
        }
    } finally {
        await browser.close();
    }
};

main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
});
