/**
 * @file Extract complete localized store descriptions from the canonical markdown.
 */
import fs from 'node:fs';
import path from 'node:path';

import { LOCALES, validateCatalogs } from '../i18n/catalogs';

export const DESCRIPTION_SOURCE = path.resolve(__dirname, '../../docs/store/STORE_DESCRIPTIONS.md');

/**
 * Character range accepted by Edge Add-ons, the narrowest of the three stores.
 */
export const DESCRIPTION_LENGTH = { min: 250, max: 10000 } as const;

/**
 * Describe the layout that every translation must share with the English text.
 *
 * @param description - Exported description with `•` bullets.
 *
 * @returns Bullet and paragraph counts.
 */
const describeLayout = (description: string): string => {
    const bullets = description.match(/^• /gm)?.length ?? 0;
    return `${bullets} bullets, ${description.split(/\n{2,}/).length} paragraphs`;
};

/**
 * Split locale sections and reject listing packs that are incomplete or out of step with English.
 *
 * @param content - Markdown with one `## Language (locale)` section per locale.
 *
 * @returns Description text keyed by locale.
 *
 * @throws If a locale is duplicated, missing or unexpected, its description is outside the store length range,
 * or its bullet or paragraph count differs from English.
 */
export const extractDescriptions = (content: string): Record<string, string> => {
    const headings = Array.from(content.matchAll(/^## .+ \(([a-zA-Z0-9_]+)\)\s*$/gm));
    const descriptions: Record<string, string> = {};
    headings.forEach((heading, index) => {
        const locale = heading[1]!;
        if (Object.hasOwn(descriptions, locale)) {
            throw new Error(`Duplicate store description: ${locale}`);
        }
        const start = heading.index + heading[0].length;
        const end = headings[index + 1]?.index ?? content.length;
        descriptions[locale] = content.slice(start, end).trim().replace(/^- /gm, '• ');
    });
    if (JSON.stringify(Object.keys(descriptions).sort()) !== JSON.stringify([...LOCALES].sort())) {
        throw new Error(`Store descriptions must cover exactly the ${LOCALES.length} source locales`);
    }
    const englishLayout = describeLayout(descriptions.en!);
    Object.entries(descriptions).forEach(([locale, description]) => {
        const { min, max } = DESCRIPTION_LENGTH;
        if (description.length < min || description.length > max) {
            throw new Error(`Store description must have ${min} to ${max} characters: ${locale}`);
        }
        const layout = describeLayout(description);
        if (layout !== englishLayout) {
            throw new Error(`Store description layout differs from English (${englishLayout}): ${locale} (${layout})`);
        }
    });
    return descriptions;
};

if (require.main === module) {
    validateCatalogs();
    const descriptions = extractDescriptions(fs.readFileSync(DESCRIPTION_SOURCE, 'utf8'));
    const output = path.resolve(__dirname, '../../build/store-descriptions');
    fs.mkdirSync(output, { recursive: true });
    Object.entries(descriptions).forEach(([locale, description]) => {
        fs.writeFileSync(path.join(output, `${locale}.txt`), `${description}\n`);
    });
    process.stdout.write(`Generated ${Object.keys(descriptions).length} descriptions in build/store-descriptions/.\n`);
}
