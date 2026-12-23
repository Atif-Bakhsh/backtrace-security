import { describe, expect, it } from 'vitest';
import arabic from '../../messages/ar';
import english from '../../messages/en';

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  return new Map(
    Object.entries(tree).flatMap(([key, value]) =>
      typeof value === 'string'
        ? [[`${prefix}${key}`, value] as const]
        : [...flatten(value, `${prefix}${key}.`)],
    ),
  );
}

/** Argument and tag names, ignoring the words inside plural branches. */
const namesIn = (message: string) =>
  [...new Set([...message.matchAll(/\{(\w+)[,}]|<(\w+)>/g)].map(([, a, b]) => a ?? b))].sort();

const en = flatten(english);
const ar = flatten(arabic);

describe('Arabic messages', () => {
  it('cover exactly the same keys as English', () => {
    expect([...ar.keys()].sort()).toEqual([...en.keys()].sort());
  });

  it('use the same values and tags as English', () => {
    const mismatches = [...en].filter(
      ([key, message]) => namesIn(message).join() !== namesIn(ar.get(key) ?? '').join(),
    );
    expect(mismatches).toEqual([]);
  });

  it('give every plural all six Arabic forms', () => {
    const incomplete = [...ar].filter(
      ([, message]) =>
        message.includes(', plural,') &&
        !['zero', 'one', 'two', 'few', 'many', 'other'].every((form) =>
          message.includes(`${form} {`),
        ),
    );
    expect(incomplete).toEqual([]);
  });
});
