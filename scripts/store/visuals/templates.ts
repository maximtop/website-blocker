/**
 * @file HTML layouts of the Chrome Web Store screenshots, promo images and preview sheet.
 */

const COLORS = {
    navy: '#10192E',
    navy2: '#25314F',
    red: '#E5483B',
    paper: '#F6F3EE',
    sand: '#E4DED3',
    mist: '#B4C0D6',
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
 * Draws the "blocked" road sign.
 *
 * @param size - Width and height in pixels.
 *
 * @returns Inline SVG.
 */
const sign = (size: number): string => {
    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" style="flex:none;display:block">
<g fill="none" stroke="${COLORS.red}" stroke-width="11"><circle cx="50" cy="50" r="44"/>
<path d="M19 19 81 81"/></g></svg>`;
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
 * Lays out the small promo tile.
 *
 * @returns The tile as an HTML document.
 */
export const tile = (): string => {
    return document(SIZES.tile, `
body{position:relative;box-shadow:inset 0 0 0 2px ${COLORS.navy2}}
h1{position:absolute;left:28px;top:22px;font-size:38px;letter-spacing:-.6px;color:#fff;line-height:1.1}
.win{position:absolute;left:28px;top:80px;width:384px;height:176px;border-radius:16px;overflow:hidden;
    background:${COLORS.paper}}
.strip{height:26px;background:${COLORS.sand};display:flex;gap:7px;align-items:center;padding-left:14px}
.strip s{width:9px;height:9px;border-radius:50%;background:#B5AC9B}
.row{height:150px;display:flex;align-items:center;justify-content:center;gap:20px}
b{display:block;font-size:52px;letter-spacing:-1px;color:${COLORS.navy};line-height:1}
em{display:inline-block;margin-top:12px;font:700 25px ${FONT};background:${COLORS.navy};color:#fff;
    border-radius:24px;padding:8px 20px 9px}`, `
<h1>Website Blocker</h1><div class="win"><div class="strip"><s></s><s></s><s></s></div>
<div class="row">${sign(116)}<div><b>Blocked</b><em>for 1 hour</em></div></div></div>`);
};

/**
 * Lays out the marquee. All content sits in the central 1000x400 area, which survives cropping.
 *
 * @returns The marquee as an HTML document.
 */
export const marquee = (): string => {
    const rows = [['social.example', '15 min'], ['video.example', '30 min'], ['news.example', '60 min']]
        .map(([site, duration]) => `<li>${sign(60)}<span>${site}</span><em>${duration}</em></li>`)
        .join('');
    return document(SIZES.marquee, `
.safe{position:absolute;left:200px;top:80px;width:1000px;height:400px;display:flex;align-items:center;
    justify-content:space-between}
h1{font-size:92px;line-height:.98;letter-spacing:-2.5px;color:#fff}
p{margin-top:24px;font-size:29px;line-height:1.35;color:${COLORS.mist}}
ul{list-style:none;padding:0;width:548px;display:grid;gap:20px}
li{height:116px;border-radius:58px;background:${COLORS.paper};display:flex;align-items:center;gap:18px;
    padding:0 20px 0 26px}
li span{flex:1;font-weight:700;font-size:32px;letter-spacing:-.4px;color:${COLORS.navy}}
li em{font:700 34px ${FONT};letter-spacing:-.4px;background:${COLORS.navy};color:#fff;border-radius:38px;
    height:76px;line-height:76px;width:172px;text-align:center}`, `
<div class="safe"><div><h1>Website<br>Blocker</h1><p>Choose the sites.<br>Choose how long.</p></div>
<ul>${rows}</ul></div>`);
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
