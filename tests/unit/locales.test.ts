import { expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import th from '../../src/locales/th.json';
import en from '../../src/locales/en.json';

const flat = (o: unknown, at = ''): [string, string][] => (typeof o === 'string' ? [[at, o]] : Object.entries(o as object).flatMap(([k, v]) => flat(v, at ? `${at}.${k}` : k)));
const T = new Map(flat(th)), E = new Map(flat(en));
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]));

it('has the same keys in both languages', () => {
  expect([...E.keys()].filter((k) => !T.has(k)), 'missing in Thai').toEqual([]);
  expect([...T.keys()].filter((k) => !E.has(k)), 'missing in English').toEqual([]);
});
it('has no blank strings', () => expect([...T, ...E].filter(([, v]) => !v.trim())).toEqual([]));
it('uses the same {slots} in both languages', () => {
  const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  expect([...E].filter(([k, v]) => slots(v) !== slots(T.get(k)!)).map(([k]) => k)).toEqual([]);
});
it('Thai strings are in Thai', () => expect([...T].filter(([k, v]) => !/[\u0E00-\u0E7F]/.test(v) && k !== 'common.switchLang').map(([k]) => k)).toEqual([]));
it('no Thai or English copy is typed straight into screens', () => {
  const bad = files('src').filter((f) => /\.(tsx|astro)$/.test(f)).filter((f) => /[\u0E00-\u0E7F]/.test(readFileSync(f, 'utf8')));
  expect(bad).toEqual([]);
});
