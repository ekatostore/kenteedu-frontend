/** The next section letter for a grade level (03/06's "+"): A, B, C… then Z, then "Section 27". */
export function nextSection(existing: string[]): string {
  const taken = new Set(existing.map((section) => section.trim().toUpperCase()));
  for (let code = 65; code <= 90; code += 1) {
    const letter = String.fromCharCode(code);
    if (!taken.has(letter)) return letter;
  }
  let number = existing.length + 1;
  while (taken.has(`SECTION ${number}`)) number += 1;
  return `Section ${number}`;
}
