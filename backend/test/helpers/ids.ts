// Deterministic unique numeric IDs for mock repositories; production uses PostgreSQL sequences.
let sequence = 0;
export function nextId(): number {
  return ++sequence;
}
