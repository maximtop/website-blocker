/**
 * @file HTML layouts of the Chrome Web Store screenshots, promo images and preview sheet.
 */

const COLORS = {
    navy: '#10192E',
    navy2: '#25314F',
    red: '#E5483B',
    paper: '#F6F3EE',
    sand: '#E4DED3',
    stone: '#B5AC9B',
    edge: '#3A4A75',
};
const FONT = 'Helvetica, Arial, sans-serif';

/**
 * Width and height of an image in pixels.
 */
export interface Size {
    /**
     * Horizontal size.
     */
    width: number;

    /**
     * Vertical size.
     */
    height: number;
}

/**
 * Sizes that the store requires.
 */
export const SIZES = {
    slide: { width: 1280, height: 800 },
    tile: { width: 440, height: 280 },
    marquee: { width: 1400, height: 560 },
} as const satisfies Record<string, Size>;

/**
 * Width of the preview sheet in pixels.
 */
export const SHEET_WIDTH = 2240;

const BAND = {
    height: 148,
    padding: 64,
    gap: 28,
    sign: 68,
};
const BAR = 60;

/**
 * Caption size limits and the width left for it next to the sign, in CSS pixels.
 */
export const CAPTION = {
    maxSize: 60,
    minSize: 36,
    maxWidth: SIZES.slide.width - 2 * BAND.padding - BAND.gap - BAND.sign,
} as const;

/**
 * Part of a slide that shows the captured extension page.
 */
export const VIEW_SIZE: Size = { width: SIZES.slide.width, height: SIZES.slide.height - BAND.height - BAR };

/**
 * File name of each slide and the zoom applied to its extension page, in the upload order of the
 * Developer Dashboard. The timer zoom keeps the page at least 992px wide, where Bootstrap widens the
 * form enough for the longest duration label.
 */
export const VIEWS = {
    blocked: { file: '1-blocked-page.png', zoom: 1.8 },
    timer: { file: '2-timed-blocking.png', zoom: 1.28 },
    list: { file: '3-site-list.png', zoom: 1.5 },
} as const;

/**
 * Name of a captured extension page.
 */
export type View = keyof typeof VIEWS;

/**
 * Escapes a text for HTML content.
 *
 * @param text - Plain text.
 *
 * @returns Markup that renders the same text.
 */
const escapeHtml = (text: string): string => {
    return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
};

/**
 * Scripts whose letters break apart or lose ligatures when letter spacing is tightened.
 */
const UNTRACKED_LANGUAGES = new Set(['ar', 'bn', 'fa', 'he', 'hi', 'ja', 'ko', 'th', 'zh']);

/**
 * The "blocked" road sign in a 100x100 box.
 */
const SIGN = `<g fill="none" stroke="${COLORS.red}" stroke-width="11"><circle cx="50" cy="50" r="44"/>
<path d="M19 19 81 81"/></g>`;

/**
 * Draws the "blocked" road sign.
 *
 * @param size - Width and height in pixels.
 *
 * @returns Inline SVG.
 */
const sign = (size: number): string => {
    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="flex:none;display:block">
${SIGN}</svg>`;
};

/**
 * Wraps a layout of a fixed size on the navy background.
 *
 * @param size - Page size.
 * @param css - Rules of the layout.
 * @param body - Markup of the layout.
 * @param attributes - Attributes of the root element.
 *
 * @returns The HTML document.
 */
const document = (size: Size, css: string, body: string, attributes = ''): string => {
    return `<!doctype html><html ${attributes}><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:${size.width}px;height:${size.height}px;overflow:hidden;background:${COLORS.navy};font-family:${FONT};
    -webkit-font-smoothing:antialiased}
${css}</style><body>${body}</body></html>`;
};

/**
 * Content of one screenshot slide.
 */
interface Slide {
    /**
     * Benefit line in the top band.
     */
    caption: string;

    /**
     * Extension name shown in the address field.
     */
    name: string;

    /**
     * Data URI of the captured extension page.
     */
    shot: string;

    /**
     * Data URI of the extension icon.
     */
    icon: string;

    /**
     * Language tag of the catalog, which selects fonts.
     */
    language: string;

    /**
     * Text direction of the captured extension page.
     */
    direction: string;
}

/**
 * Lays out one slide: caption band, slim browser bar and the real UI up to the edges.
 *
 * @param content - Texts and images of the slide.
 *
 * @returns The slide as an HTML document.
 */
export const slide = (content: Slide): string => {
    const {
        caption,
        name,
        shot,
        icon,
        language,
        direction,
    } = content;
    const base = language.split('-')[0]!;
    const tracking = UNTRACKED_LANGUAGES.has(base) ? '0' : '-1px';
    return document(SIZES.slide, `
.band{height:${BAND.height}px;padding:0 ${BAND.padding}px;display:flex;align-items:center;gap:${BAND.gap}px;
    color:#fff}
.cap{font-weight:700;font-size:${CAPTION.maxSize}px;letter-spacing:${tracking};white-space:nowrap}
.bar{height:${BAR}px;background:${COLORS.sand};display:flex;align-items:center;gap:20px;padding:0 28px}
.dots{display:flex;gap:9px}.dots s{width:13px;height:13px;border-radius:50%;background:#C3BBAC}
.addr{flex:1;height:36px;border-radius:18px;background:#fff;display:flex;align-items:center;gap:10px;
    padding:0 16px;font-size:18px;color:${COLORS.navy}}
.addr img{width:20px;height:20px}
.act{width:44px;height:44px;border-radius:10px;display:grid;place-items:center}
.act img{width:28px;height:28px}
.view{height:${VIEW_SIZE.height}px;background:#fff;overflow:hidden}
.view img{width:${VIEW_SIZE.width}px;height:${VIEW_SIZE.height}px;display:block}`, `
<div class="band">${sign(BAND.sign)}<div class="cap">${escapeHtml(caption)}</div></div>
<div class="bar"><div class="dots"><s></s><s></s><s></s></div>
<div class="addr"><img src="${icon}">${escapeHtml(name)}</div>
<div class="act"><img src="${icon}"></div></div>
<div class="view"><img src="${shot}"></div>
<script>
const caption = document.querySelector('.cap');
for (let size = ${CAPTION.maxSize}; size > ${CAPTION.minSize}; size -= 1) {
    if (caption.getBoundingClientRect().width <= ${CAPTION.maxWidth}) break;
    caption.style.fontSize = (size - 1) + 'px';
}
</script>`, `lang="${language}" dir="${direction}"`);
};

/**
 * Kinds of distracting sites as pictograms in a 100x100 box.
 */
const SITES = {
    chat: '<path d="M33 28h34a8 8 0 0 1 8 8v21a8 8 0 0 1-8 8H52L37 79V65h-4a8 8 0 0 1-8-8V36a8 8 0 0 1 8-8z"/>',
    video: '<path d="M38 28 76 50 38 72z" stroke-width="8" stroke-linejoin="round"/>',
    shop: `<path d="M31 42h38l4 31H27z" stroke-width="5" stroke-linejoin="round"/>
<path d="M40 46V35a10 10 0 0 1 20 0v11" fill="none" stroke-width="6"/>`,
} as const;

/**
 * Position and size of a drawing in image pixels.
 */
interface Box extends Size {
    /**
     * Left edge.
     */
    x: number;

    /**
     * Top edge.
     */
    y: number;
}

/**
 * Draws a browser window with the "blocked" sign in the middle of its page.
 *
 * @param box - Outer edges of the window.
 * @param signSize - Width and height of the sign.
 * @param site - Pictogram of the blocked site behind the sign.
 *
 * @returns SVG markup.
 */
const blockedWindow = (box: Box, signSize: number, site = ''): string => {
    const bar = Math.round(box.height * 0.15);
    const dots = [0, 1, 2]
        .map((index) => `<circle cx="${bar * (0.65 + index * 0.52)}" cy="${bar / 2}" r="${bar * 0.17}"/>`)
        .join('');
    const left = (box.width - signSize) / 2;
    const top = bar + (box.height - bar - signSize) / 2;
    // The wider slash in the page color keeps the sign and the pictogram apart.
    const picture = site && `<g fill="${COLORS.navy}" stroke="${COLORS.navy}" stroke-width="0">${site}</g>
<path d="M19 19 81 81" stroke="${COLORS.paper}" stroke-width="15"/>`;
    return `<svg x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}">
<rect width="100%" height="100%" rx="${bar / 2}" fill="${COLORS.paper}"/>
<path d="M0 ${bar}v-${bar / 2}a${bar / 2} ${bar / 2} 0 0 1 ${bar / 2}-${bar / 2}h${box.width - bar}
a${bar / 2} ${bar / 2} 0 0 1 ${bar / 2} ${bar / 2}v${bar / 2}z" fill="${COLORS.sand}"/>
<g fill="${COLORS.stone}">${dots}</g>
<g transform="translate(${left} ${top}) scale(${signSize / 100})">${picture}${SIGN}</g></svg>`;
};

/**
 * Clock hands for a stopwatch that names no exact duration.
 */
const HANDS = `<path d="M0-22V0H16" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"
    stroke-linejoin="round"/>`;

/**
 * Draws a stopwatch with a part of the hour marked in red. A navy outline separates it from the window.
 *
 * @param x - Horizontal center of the dial.
 * @param y - Vertical center of the dial.
 * @param radius - Radius of the dial.
 * @param minutes - Marked part of the hour.
 * @param face - Markup in the middle of the dial, in a box of 100 units around the center.
 *
 * @returns SVG markup.
 */
const stopwatch = (x: number, y: number, radius: number, minutes: number, face: string): string => {
    const body = '<rect x="-10" y="-70" width="20" height="26" rx="5"/><circle r="50"/>';
    const ring = 2 * Math.PI * 35;
    const track = '<circle r="35" transform="rotate(-90)"';
    return `<g transform="translate(${x} ${y}) scale(${radius / 50})">
<g fill="${COLORS.navy}" stroke="${COLORS.navy}" stroke-width="16">${body}</g>
<g fill="${COLORS.paper}">${body}</g><circle r="40" fill="${COLORS.navy}"/>
<g fill="none" stroke-width="10">${track} stroke="${COLORS.navy2}"/>
${track} stroke="${COLORS.red}" stroke-dasharray="${(ring * minutes) / 60} ${ring}"/></g>${face}</g>`;
};

/**
 * Wraps a wordless promo image. The store shows it in every language, and the outline keeps its edges
 * visible on a dark page.
 *
 * @param size - Image size.
 * @param content - SVG markup.
 *
 * @returns The HTML document.
 */
const promo = (size: Size, content: string): string => {
    return document(size, `
svg{display:block}
text{font:700 30px ${FONT};letter-spacing:-.5px;fill:#fff;text-anchor:middle}`, `
<svg width="${size.width}" height="${size.height}">${content}
<rect x="1" y="1" width="${size.width - 2}" height="${size.height - 2}" fill="none" stroke="${COLORS.edge}"
    stroke-width="2"/></svg>`);
};

/**
 * Lays out the small promo tile: a blocked window and a stopwatch.
 *
 * @returns The tile as an HTML document.
 */
export const tile = (): string => {
    const window = {
        x: 44,
        y: 24,
        width: 300,
        height: 232,
    };
    return promo(SIZES.tile, blockedWindow(window, 160) + stopwatch(344, 198, 56, 15, HANDS));
};

/**
 * Lays out the marquee: three kinds of sites, each blocked for one of the preset durations. They sit in the
 * central 1000x400 area, which survives cropping. The faint windows fill the sides outside it.
 *
 * @returns The marquee as an HTML document.
 */
export const marquee = (): string => {
    const window = { y: 98, width: 280, height: 312 };
    const left = 222;
    const step = 323;
    const blocks = ([['chat', 15], ['video', 30], ['shop', 60]] as const).map(([site, minutes], index) => {
        const x = left + index * step;
        return blockedWindow({ ...window, x }, 200, SITES[site])
            + stopwatch(x + 248, 400, 62, minutes, `<text y="10.5">${minutes}</text>`);
    });
    const sides = [left - step, 1221].map((x) => blockedWindow({ ...window, x }, 200)).join('');
    return promo(SIZES.marquee, `<g opacity=".14">${sides}</g>${blocks.join('')}`);
};

/**
 * One locale of the preview sheet.
 */
export interface SheetRow {
    /**
     * Locale folder name.
     */
    locale: string;

    /**
     * Data URIs of its slides in upload order.
     */
    slides: string[];
}

/**
 * Lays out a review sheet with every localized slide, two locales per line.
 *
 * @param rows - Slides of each locale.
 *
 * @returns The sheet as an HTML document that grows with the number of locales.
 */
export const sheet = (rows: SheetRow[]): string => {
    const cells = rows.map(({ locale, slides }) => {
        const images = slides.map((source) => `<img src="${source}">`).join('');
        return `<section><h2>${locale}</h2>${images}</section>`;
    }).join('');
    return `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:${SHEET_WIDTH}px;padding:32px;background:#fff;color:${COLORS.navy};font-family:${FONT}}
main{display:grid;grid-template-columns:1fr 1fr;gap:16px 48px}
section{display:flex;align-items:center;gap:8px}
h2{width:80px;font-size:20px}
img{width:320px;height:200px;outline:1px solid #DDE1E8}</style><main>${cells}</main>`;
};
