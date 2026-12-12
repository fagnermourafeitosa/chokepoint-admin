// Admin 072 prototype: the key and slug rules of Backend 119 (Decisions 5 and 18).

// The key the Admin pre-fills from the server name (Backend 119, Decision 5): lowercase letters,
// digits and hyphens, starting with a letter, at most 32 characters.
export function keyFromName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+|-+$/g, '').slice(0, 32).replace(/-+$/, '');
}

export function keyError(key: string, taken: string[]) {
  if (!key) return 'Enter a key.';
  if (!/^[a-z][a-z0-9-]{0,31}$/.test(key)) return 'Use lowercase letters, digits and hyphens, starting with a letter. Up to 32 characters.';
  if (taken.includes(key)) return 'Another MCP server of this environment uses this key.';
  return undefined;
}
