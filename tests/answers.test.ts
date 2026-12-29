import { describe, expect, it } from 'vitest';
import { isOneTypoApart, resolveAnswer, suggest } from '../src/game/answers.ts';
import { COUNTRIES } from '../src/game/countries.ts';
import { normalise } from '../src/game/normalise.ts';

const id = (text: string) => {
  const r = resolveAnswer(text);
  return r.kind === 'match' ? r.id : r.kind;
};

describe('normalise', () => {
  it('ignores case, accents, punctuation, "the" and "and" versus "&"', () => {
    expect(normalise("CÔTE D'IVOIRE")).toBe(normalise('cote d’ivoire'));
    expect(normalise('The Gambia')).toBe('gambia');
    expect(normalise('Trinidad & Tobago')).toBe(normalise('trinidad and tobago'));
    expect(normalise('Guinea-Bissau')).toBe(normalise('guinea bissau'));
    expect(normalise('St. Lucia')).toBe(normalise('st lucia'));
    expect(normalise('  ')).toBe('');
  });
  it('keeps "the" and "and" inside words', () => {
    expect(normalise('Netherlands')).toBe('netherlands');
    expect(normalise('Andorra')).toBe('andorra');
  });
});

describe('accepted answers', () => {
  it('resolve to exactly one country each', () => {
    const owner = new Map<string, string>();
    for (const c of COUNTRIES) {
      for (const answer of c.answers) {
        const key = normalise(answer);
        expect(owner.get(key) ?? c.id, answer).toBe(c.id);
        owner.set(key, c.id);
        expect(resolveAnswer(answer), answer).toEqual({ kind: 'match', id: c.id, corrected: false });
      }
    }
  });

  it.each([
    ['UK', 'GBR'], ['Great Britain', 'GBR'], ['Ivory Coast', 'CIV'], ["Côte d'Ivoire", 'CIV'], ['Turkey', 'TUR'],
    ['Türkiye', 'TUR'], ['Czechia', 'CZE'], ['Czech Republic', 'CZE'], ['Burma', 'MMR'], ['Myanmar', 'MMR'],
    ['Swaziland', 'SWZ'], ['Eswatini', 'SWZ'], ['Cape Verde', 'CPV'], ['Cabo Verde', 'CPV'], ['usa', 'USA'],
    ['east timor', 'TLS'], ['holland', 'NLD'], ['st vincent & the grenadines', 'VCT'],
  ])('accepts %s', (text, expected) => expect(id(text)).toBe(expected));

  it.each([
    ['Niger', 'NER'], ['Nigeria', 'NGA'], ['Iran', 'IRN'], ['Iraq', 'IRQ'], ['Austria', 'AUT'], ['Australia', 'AUS'],
    ['Mali', 'MLI'], ['Malawi', 'MWI'], ['Slovakia', 'SVK'], ['Slovenia', 'SVN'], ['Guinea', 'GIN'],
    ['Guinea-Bissau', 'GNB'], ['Equatorial Guinea', 'GNQ'], ['Papua New Guinea', 'PNG'], ['Guyana', 'GUY'],
    ['Dominica', 'DMA'], ['Dominican Republic', 'DOM'], ['DR Congo', 'COD'], ['Democratic Republic of the Congo', 'COD'],
    ['Republic of the Congo', 'COG'], ['Congo-Brazzaville', 'COG'], ['Sudan', 'SDN'], ['South Sudan', 'SSD'],
    ['North Korea', 'PRK'], ['South Korea', 'KOR'],
  ])('keeps %s apart from its near namesakes', (text, expected) => expect(id(text)).toBe(expected));

  it('asks which one, for a name that fits two', () => {
    expect(resolveAnswer('Congo')).toEqual({ kind: 'ambiguous', ids: ['COD', 'COG'] });
    expect(resolveAnswer('korea').kind).toBe('ambiguous');
  });
});

describe('typos', () => {
  it('counts one edit, including a swap', () => {
    expect(isOneTypoApart('brazil', 'brasil')).toBe(true);
    expect(isOneTypoApart('brzail', 'brazil')).toBe(true);
    expect(isOneTypoApart('brazl', 'brazil')).toBe(true);
    expect(isOneTypoApart('brazzil', 'brazil')).toBe(true);
    expect(isOneTypoApart('brazil', 'brazil')).toBe(false);
    expect(isOneTypoApart('brasel', 'brazil')).toBe(false);
  });
  it.each([
    ['Autsria', 'AUT'], ['Austalia', 'AUS'], ['Nigerria', 'NGA'], ['Malawii', 'MWI'], ['Slovakai', 'SVK'],
    ['Dominca', 'DMA'], ['Guinee', 'GIN'], ['Phillippines', 'PHL'], ['Phillipines', 'unknown'], ['Philipines', 'PHL'], ['Columbia', 'COL'],
    ['Equitorial Guinea', 'GNQ'], ['Dominican Republik', 'DOM'], ['Kyrgystan', 'KGZ'],
  ])('%s → %s', (text, expected) => expect(id(text)).toBe(expected));

  it('never corrects short names', () => {
    for (const text of ['Irap', 'Irat', 'Mail', 'Nigr', 'Chid', 'Cubba']) expect(id(text)).toBe('unknown');
  });
  it('never guesses between two countries that are equally close', () => {
    expect(id('Nigeri')).toBe('unknown'); // Niger or Nigeria
    expect(id('Slovania')).toBe('unknown'); // Slovakia or Slovenia
  });
  it('reports unknown names', () => {
    for (const text of ['', '!!', 'Atlantis', 'Vatican City', 'Scotland', 'Kosovo']) expect(id(text)).toBe('unknown');
  });
});

describe('autocomplete', () => {
  it('waits for two letters and shows at most five', () => {
    expect(suggest('g')).toEqual([]);
    expect(suggest('ma').length).toBe(5);
  });
  it('puts names that start with the text first', () => {
    expect(suggest('guinea').map((s) => s.name)).toEqual(['Guinea', 'Guinea-Bissau', 'Equatorial Guinea', 'Papua New Guinea']);
  });
  it('finds alternative names, and says so', () => {
    expect(suggest('burm')).toEqual([{ id: 'MMR', name: 'Myanmar', via: 'Burma' }]);
  });
  it('leaves out countries already guessed', () => {
    expect(suggest('nige', ['NER']).map((s) => s.id)).toEqual(['NGA']);
  });
});
