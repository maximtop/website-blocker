import fs from 'node:fs';

import { describe, expect, it } from 'vitest';

import { LOCALES, validateCatalog, validateCatalogs } from '../../scripts/i18n/catalogs';
import { DESCRIPTION_SOURCE, extractDescriptions } from '../../scripts/store/descriptions';
import english from '../../src/_locales/en/messages.json';

import type { Catalog } from '../../scripts/i18n/catalogs';

const BODY = `${'x'.repeat(300)}\n\n- One\n- Two`;

const storePack = (body: string, overrides: Record<string, string> = {}): string => {
    return LOCALES.map((locale) => `## Language (${locale})\n\n${overrides[locale] ?? body}`).join('\n\n');
};

describe('shipped translation sources', () => {
    it('contains every message and placeholder in each of the 40 catalogs', () => {
        expect(() => validateCatalogs()).not.toThrow();
    });

    it.each(['missing', 'empty', 'placeholder', 'position', 'metadata', 'length'])(
        'rejects a broken catalog: %s',
        (damage) => {
            const catalog: Catalog = structuredClone(english);
            if (damage === 'missing') {
                delete catalog.closeTab;
            }
            if (damage === 'empty') {
                catalog.closeTab!.message = ' ';
            }
            if (damage === 'placeholder') {
                catalog.invalidWebsite!.message = 'Invalid website';
            }
            if (damage === 'position') {
                catalog.invalidWebsite!.placeholders = { website: { content: '$2' } };
            }
            if (damage === 'metadata') {
                catalog.catalogLocale!.message = 'ar';
            }
            if (damage === 'length') {
                catalog.extensionDescription!.message = 'x'.repeat(133);
            }
            expect(() => validateCatalog('en', catalog)).toThrow();
        },
    );

    it('exports a store description for every language', () => {
        const source = fs.readFileSync(DESCRIPTION_SOURCE, 'utf8');
        const descriptions = extractDescriptions(source);
        expect(Object.keys(descriptions)).toHaveLength(40);
        Object.values(descriptions).forEach((description) => {
            expect(description).toContain('https://github.com/maximtop/website-blocker');
            expect(description).not.toMatch(/^## /m);
            expect(description).toContain('• ');
        });
    });

    it('rejects incomplete and duplicate store description packs', () => {
        expect(() => extractDescriptions('## English (en)\n\nDescription')).toThrow('source locales');
        expect(() => extractDescriptions('## English (en)\nOne\n## English (en)\nTwo')).toThrow('Duplicate');
    });

    it.each([250, 10000])('accepts store descriptions of %i characters', (length) => {
        expect(() => extractDescriptions(storePack('x'.repeat(length)))).not.toThrow();
    });

    it.each([0, 249, 10001])('rejects a store description of %i characters', (length) => {
        const source = storePack('x'.repeat(300), { ru: 'x'.repeat(length) });
        expect(() => extractDescriptions(source)).toThrow('characters: ru');
    });

    it.each([
        ['a lost bullet', BODY.replace('\n- Two', '')],
        ['a lost paragraph', BODY.replace('\n\n', '\n')],
    ])('rejects a translation with %s', (_, translation) => {
        expect(() => extractDescriptions(storePack(BODY, { ru: translation }))).toThrow('ru (');
    });
});
