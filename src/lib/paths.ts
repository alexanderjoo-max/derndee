import type { Lang } from '../domain/types';
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const asset = (p: string) => `${BASE}/${p.replace(/^\//, '')}`;
export const page = (lang: Lang, p = '') => `${BASE}/${lang}/${p ? p.replace(/^\/|\/$/g, '') + '/' : ''}`;
