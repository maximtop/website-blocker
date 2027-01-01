// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';

import { LOCALES } from '../../scripts/i18n/catalogs';
import { parseOptions, validateCaptions } from '../../scripts/store/visuals/build';
import captions from '../../scripts/store/visuals/captions.json';
import { settleAll } from '../../scripts/store/visuals/capture';
import { slide } from '../../scripts/store/visuals/templates';

describe('store visuals options', () => {
    it('renders every locale by default', () => {
        expect(parseOptions(['--ext', 'build']).locales).toEqual(LOCALES);
    });

    it('accepts spaces around locale names', () => {
        expect(parseOptions(['--ext', 'build', '--locales', 'en, de']).locales).toEqual(['en', 'de']);
    });

    it.each([
        ['a missing build', []],
        ['an empty build', ['--ext=']],
        ['an empty output directory', ['--ext=build', '--out=']],
        ['an empty sheet path', ['--ext=build', '--sheet=']],
        ['an empty locale', ['--ext=build', '--locales=en,']],
        ['the packaged alias of a source locale', ['--ext=build', '--locales=no']],
    ])('rejects %s', (_, args) => {
        expect(() => parseOptions(args)).toThrow();
    });
});

describe('store visuals captions', () => {
    it('ships a caption for every view of the 40 locales', () => {
        expect(() => validateCaptions(captions)).not.toThrow();
    });

    it('rejects an empty caption', () => {
        expect(() => validateCaptions({ ...captions, de: { ...captions.de, timer: ' ' } })).toThrow('de.timer');
    });

    it('rejects missing and unexpected locales', () => {
        const { de, ...incomplete } = captions;
        expect(() => validateCaptions(incomplete)).toThrow();
        expect(() => validateCaptions({ ...captions, no: de })).toThrow();
    });

    it('shows markup characters as text', () => {
        const html = slide({
            caption: 'Block <b>ads</b> &amp; more',
            name: 'A & <i>B</i>',
            shot: '',
            icon: '',
            language: 'en',
            direction: 'ltr',
        });
        const page = new DOMParser().parseFromString(html, 'text/html');
        expect(page.querySelector('.cap')?.textContent).toBe('Block <b>ads</b> &amp; more');
        expect(page.querySelector('.addr')?.textContent).toBe('A & <i>B</i>');
    });
});

describe('parallel captures', () => {
    it('reports a failed view only after the other views finish', async () => {
        let finishSlow = (): void => {};
        const slow = new Promise<void>((resolve) => {
            finishSlow = resolve;
        });
        const failure = new Error('timer failed');
        let settled = false;
        const all = settleAll([slow, Promise.reject(failure)]).finally(() => {
            settled = true;
        });
        const outcome = expect(all).rejects.toBe(failure);
        await new Promise((resolve) => {
            setTimeout(resolve);
        });
        expect(settled).toBe(false);
        finishSlow();
        await outcome;
    });
});
