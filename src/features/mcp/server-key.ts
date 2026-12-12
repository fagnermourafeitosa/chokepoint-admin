// The format of a server key and of a workspace slug (Backend 119 Implementation Decisions 5 and
// 18; Admin 072 Implementation Decisions 3 and 7): lowercase letters, digits and hyphens, starting
// with a letter, at most 32 characters.
const keyFormat = /^[a-z][a-z0-9-]{0,31}$/;
export const keyFormatError = 'Use lowercase letters, digits and hyphens, starting with a letter. Up to 32 characters.';

// keyFromName pre-fills a key or a slug from a name: lowercase, every other character run becomes a
// hyphen, the leading characters until the first letter are removed, at most 32 characters.
export function keyFromName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^[^a-z]+/, '').slice(0, 32).replace(/-+$/, '');
}

export const validKey = (key: string) => keyFormat.test(key);
