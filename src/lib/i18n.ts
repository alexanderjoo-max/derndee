import th from '../locales/th.json';
import en from '../locales/en.json';
import type { Lang } from '../domain/types';

export const LANGS: Lang[] = ['th', 'en'];
export type Messages = typeof en;
const ALL: Record<Lang, Messages> = { th: th as Messages, en };
/** Only call this at build time. Screens get their messages as props, so a page ships one language. */
export const messages = (lang: Lang) => ALL[lang];
export const pick = <K extends keyof Messages>(lang: Lang, ...keys: K[]) => Object.fromEntries(keys.map((k) => [k, ALL[lang][k]])) as Pick<Messages, K>;
