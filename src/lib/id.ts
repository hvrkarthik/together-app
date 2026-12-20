const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

/** Short, sortable-enough, collision-safe ids (time prefix + random suffix). */
export function newId(): string {
  const time = Date.now().toString(36);
  let rand = '';
  for (let i = 0; i < 8; i++) rand += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return `${time}${rand}`;
}
