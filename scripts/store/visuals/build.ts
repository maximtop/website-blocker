/**
 * @file Renders the Chrome Web Store screenshots and promo images. Usage: docs/store/STORE_VISUALS.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { chromium, type Browser, type Page } from '@playwright/test';

import { LOCALES, type Catalog } from '../../i18n/catalogs';

import captions from './captions.json';
import { capture } from './capture';
import {
    CAPTION,
    marquee,
    sheet,
    SHEET_WIDTH,
    SIZES,
    slide,
    tile,
    VIEWS,
    type SheetRow,
    type Size,
    type View,
} from './templates';

/**
 * Name of a source locale.
 */
type Locale = typeof LOCALES[number];

/**
 * Checked command-line options.
 */
interface Options {
    /**
     * Directory of the unpacked release build.
     */
    extension: string;

    /**
     * Directory that receives the images.
     */
    out: string;

    /**
     * Locales to render.
     */
    locales: Locale[];

    /**
     * Path of the preview sheet, if one is requested.
     */
    sheet: string | undefined;
}

/**
 * Reads the command line.
 *
 * @param args - Arguments after the script name.
 *
 * @returns The options with absolute paths.
 *
 * @throws If the extension path is missing, a value is empty or a locale is unknown.
 */
export const parseOptions = (args: string[]): Options => {
    const { values } = parseArgs({
        args,
        options: {
            ext: { type: 'string' },
            out: { type: 'string', default: path.resolve(__dirname, '../../../docs/store/assets') },
            locales: { type: 'string', default: LOCALES.join(',') },
            sheet: { type: 'string' },
        },
    });
    if (!values.ext?.trim()) {
        throw new Error('Pass the unpacked release build with --ext <directory>');
    }
    if (!values.out.trim()) {
        throw new Error('--out needs a directory');
    }
    if (values.sheet !== undefined && !values.sheet.trim()) {
        throw new Error('--sheet needs a file path');
    }
    const names = values.locales.split(',').map((name) => name.trim());
    const unknown = names.filter((name) => !LOCALES.some((locale) => locale === name));
    if (unknown.length > 0) {
        throw new Error(`Unknown locales in --locales: ${unknown.map((name) => `"${name}"`).join(', ')}`);
    }
    return {
        extension: path.resolve(values.ext),
        out: path.resolve(values.out),
        locales: names as Locale[],
        sheet: values.sheet && path.resolve(values.sheet),
    };
};

/**
 * Rejects an incomplete caption pack.
 *
 * @param pack - Captions keyed by locale and view.
 *
 * @throws If the locales differ from the 40 source locales or a caption is missing or empty.
 */
export const validateCaptions = (pack: Record<string, Partial<Record<View, string>>>): void => {
    if (JSON.stringify(Object.keys(pack).sort()) !== JSON.stringify([...LOCALES].sort())) {
        throw new Error('Captions must cover exactly the 40 source locales');
    }
    Object.entries(pack).forEach(([locale, texts]) => {
        (Object.keys(VIEWS) as View[]).forEach((view) => {
            if (!texts[view]?.trim()) {
                throw new Error(`Empty caption: ${locale}.${view}`);
            }
        });
    });
};

/**
 * Describes a caught value.
 *
 * @param error - Thrown value.
 *
 * @returns Its message.
 */
const errorText = (error: unknown): string => {
    return error instanceof Error ? error.message : String(error);
};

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
 * Loads a layout into a temporary page and closes the page, also after a failure.
 *
 * @param browser - Browser that renders the layout.
 * @param html - Document to render.
 * @param viewport - Page size.
 * @param shoot - Work to do with the loaded page.
 *
 * @returns The result of that work.
 */
const withLayout = async <T>(
    browser: Browser,
    html: string,
    viewport: Size,
    shoot: (page: Page) => Promise<T>,
): Promise<T> => {
    const page = await browser.newPage({ viewport });
    try {
        await page.setContent(html, { waitUntil: 'load' });
        return await shoot(page);
    } finally {
        await page.close();
    }
};

/**
 * Screenshots a slide whose caption is fully inside the band.
 *
 * @param page - Page with the slide.
 *
 * @returns The slide and the caption font size that fitted.
 *
 * @throws If the caption is still wider than its space at the smallest size.
 */
const shootSlide = async (page: Page): Promise<{ png: Buffer; size: number }> => {
    const { width, size } = await page.locator('.cap').evaluate((caption) => {
        return {
            width: caption.getBoundingClientRect().width,
            size: Number.parseFloat(getComputedStyle(caption).fontSize),
        };
    });
    if (width > CAPTION.maxWidth) {
        throw new Error(`Caption is ${Math.round(width)}px wide at ${size}px, the limit is ${CAPTION.maxWidth}px`);
    }
    return { png: await page.screenshot(), size };
};

/**
 * Renders the slides of one locale and saves them only after all of them pass their checks.
 *
 * @param browser - Browser that renders the layouts.
 * @param options - Command-line options.
 * @param icon - Data URI of the extension icon.
 * @param locale - Locale to render.
 *
 * @returns The images in upload order.
 *
 * @throws If a view cannot be captured or a caption does not fit.
 */
const buildLocale = async (browser: Browser, options: Options, icon: string, locale: Locale): Promise<Buffer[]> => {
    const { extension, out } = options;
    const messagesFile = path.join(extension, '_locales', locale, 'messages.json');
    const messages = JSON.parse(
        fs.readFileSync(messagesFile, 'utf8'),
    ) as Record<'catalogLocale' | 'extensionName', Catalog[string]>;
    const shots = await capture(extension, locale);
    const slides: { file: string; png: Buffer; size: number }[] = [];
    for (const view of Object.keys(VIEWS) as View[]) {
        const { file } = VIEWS[view];
        const html = slide({
            caption: captions[locale][view],
            name: messages.extensionName.message,
            shot: dataUri(shots[view].png),
            icon,
            language: messages.catalogLocale.message,
            direction: shots[view].direction,
        });
        try {
            slides.push({ file, ...await withLayout(browser, html, SIZES.slide, shootSlide) });
        } catch (error) {
            throw new Error(`${file}: ${errorText(error)}`, { cause: error });
        }
    }
    // The Global slot of the Dashboard takes the English set.
    const folders = locale === 'en' ? [locale, 'global'] : [locale];
    folders.forEach((folder) => {
        slides.forEach(({ file, png }) => save(path.join(out, 'screenshots', folder, file), png));
    });
    process.stdout.write(`${locale}: captions at ${slides.map(({ size }) => size).join(', ')}px\n`);
    return slides.map(({ png }) => png);
};

/**
 * Builds every asset and reports all locales that failed together.
 *
 * @throws If an option or a caption is invalid, or a locale cannot be rendered.
 */
const main = async (): Promise<void> => {
    const options = parseOptions(process.argv.slice(2));
    validateCaptions(captions);
    const icon = dataUri(fs.readFileSync(path.join(options.extension, 'assets/icons/icon-128.png')));
    const browser = await chromium.launch({ channel: 'chromium', headless: true });
    const rows: SheetRow[] = [];
    const failures: string[] = [];
    try {
        for (const locale of options.locales) {
            try {
                const slides = await buildLocale(browser, options, icon, locale);
                if (options.sheet) {
                    rows.push({ locale, slides: slides.map(dataUri) });
                }
            } catch (error) {
                failures.push(`${locale}: ${errorText(error)}`);
            }
        }
        if (failures.length > 0) {
            throw new Error(failures.join('\n'));
        }
        for (const [name, size, html] of [
            ['small-promo-tile', SIZES.tile, tile()],
            ['marquee', SIZES.marquee, marquee()],
        ] as const) {
            const png = await withLayout(browser, html, size, (page) => page.screenshot());
            save(path.join(options.out, `${name}-${size.width}x${size.height}.png`), png);
        }
        if (options.sheet) {
            const viewport = { width: SHEET_WIDTH, height: 800 };
            save(options.sheet, await withLayout(browser, sheet(rows), viewport, (page) => {
                return page.screenshot({ fullPage: true });
            }));
        }
    } finally {
        await browser.close();
    }
};

if (require.main === module) {
    main().catch((error: unknown) => {
        process.stderr.write(`${errorText(error)}\n`);
        process.exitCode = 1;
    });
}
