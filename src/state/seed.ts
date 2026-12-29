/** A fresh random seed. Games are generated from seeds, so that logic stays testable. */
export function newSeed(): string {
  const [a, b] = crypto.getRandomValues(new Uint32Array(2));
  return (a! * 2 ** 21 + (b! >>> 11)).toString(36);
}
