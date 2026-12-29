const SPECIAL: Record<string, string> = { ß: 'ss', æ: 'ae', ø: 'o', ł: 'l', đ: 'd', ı: 'i' };

/** Ignores case, accents, spaces, punctuation, "the", and "and" versus "&". */
export function normalise(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[ßæøłđı]/g, (letter) => SPECIAL[letter] ?? letter)
    .replace(/&/g, ' and ')
    .replace(/['’‘ʻ`.]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((word) => word && word !== 'the' && word !== 'and')
    .join('');
}
