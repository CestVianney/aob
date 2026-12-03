// Translations: placeholders must survive, plurals must pick the right form.
import { setLanguage, t, tn } from '../src/i18n';
import { FR } from '../src/i18n/fr';

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

afterEach(() => setLanguage('en'));

describe('French dictionary', () => {
  it.each(Object.entries(FR))('keeps the placeholders of %j', (en, fr) => {
    expect(placeholders(fr)).toEqual(placeholders(en));
  });

  it('has no empty translations', () => {
    expect(Object.entries(FR).filter(([, fr]) => !fr.trim())).toEqual([]);
  });
});

describe('t and tn', () => {
  it('fills placeholders and falls back to English', () => {
    expect(t('Twist card for round {n}', { n: 2 })).toBe('Twist card for round 2');
    setLanguage('fr');
    expect(t('A text with no French entry')).toBe('A text with no French entry');
  });

  it('uses the plural for 0 in English and the singular for 0 in French', () => {
    expect(tn(0, '{n} game', '{n} games')).toBe('0 games');
    expect(tn(1, '{n} game', '{n} games')).toBe('1 game');
    setLanguage('fr');
    expect(tn(0, '{n} game', '{n} games')).toBe(t('{n} game', { n: 0 }));
  });
});
