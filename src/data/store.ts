import { useEffect, useReducer } from 'preact/hooks';
import type { Area, State } from '../domain/types';
import type { Geometry } from '../domain/geo';
import { asset } from '../lib/paths';
import { applyRetention, emptyState, RuleError, upgradeProducts } from './actions';
import { clearImages, deleteImages, tidyImages } from './images';

/**
 * The only door to saved data. Screens call `read` and `change`; rules live in actions.ts.
 * A hosted backend replaces this file. See BACKEND.md.
 */
export interface AreaShape { type: 'Feature'; geometry: Geometry; properties: Area }
export interface Place { k: string; th: string; en: string; ref: string; p: [number, number] }

const KEY = 'derndee-state-v1';
const DEMO = import.meta.env.PUBLIC_MODE !== 'live';
let state: State | null = null;
let shapes: AreaShape[] = [];
let samples = new Map<string, string>(); // demo walker id → its untouched JSON, so only edits are saved
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

type Saved = State & { removed?: string[] };

function build(): State {
  const raw = localStorage.getItem(KEY);
  let saved: Saved | null = null;
  try { const p = raw && JSON.parse(raw); if (p?.version === 1) saved = p; } catch { /* unreadable: start clean */ }
  const s: State = saved ? { ...emptyState(), ...saved } : emptyState();
  delete (s as Saved).removed;
  s.products = upgradeProducts(s.products);
  return s;
}

async function load(): Promise<State> {
  const res = await fetch(asset('data/areas.json'));
  if (!res.ok) throw new Error('areas');
  shapes = (await res.json()).features;
  await hydrate();
  return state!;
}

async function hydrate() {
  const fresh = !localStorage.getItem(KEY);
  const s = build();
  if (DEMO) {
    const demo = await import('./demo');
    const areas = shapes.map((f) => f.properties);
    const want = Math.min(5000, Number(new URLSearchParams(location.search).get('walkers')) || 600);
    const base = demo.demoWalkers(areas, want);
    samples = new Map(base.map((w) => [w.id, JSON.stringify(w)]));
    const removed = new Set((JSON.parse(localStorage.getItem(KEY) ?? '{}') as Saved).removed ?? []);
    const edited = new Map(s.walkers.map((w) => [w.id, w]));
    s.walkers = [...base.filter((w) => !edited.has(w.id) && !removed.has(w.id)), ...edited.values()];
    if (fresh) { demo.demoCampaign(s, areas); demo.demoRequests(s, areas); }
    state = s;
    if (fresh) save();
  } else state = s;
  const old = applyRetention(state);
  if (old.length) { save(); void deleteImages(old).catch(() => {}); }
  void tidyImages((localStorage.getItem(KEY) ?? '') + (localStorage.getItem('derndee-draft-v1') ?? '')).catch(() => {});
}

function save() {
  const s = state!;
  const here = new Set(s.walkers.map((w) => w.id));
  const out: Saved = {
    ...s,
    walkers: s.walkers.filter((w) => !w.demo || samples.get(w.id) !== JSON.stringify(w)),
    removed: [...samples.keys()].filter((id) => !here.has(id)),
  };
  localStorage.setItem(KEY, JSON.stringify(out));
}

let loading: Promise<State> | null = null;
export const ready = () => (loading ??= load().catch((e) => { loading = null; throw e; }));
export const read = () => state!;
export const areaShapes = () => shapes;
export const areaById = (id: string) => shapes.find((f) => f.properties.id === id)?.properties;

/** Runs one rule from actions.ts. On any error nothing is kept. Returns the error key to show, or null. */
export function change(f: (s: State) => void): string | null {
  const before = state!;
  const next = structuredClone(before);
  try { f(next); } catch (e) { if (e instanceof RuleError) return e.code; console.error(e); return 'state'; }
  state = next;
  try { save(); } catch { state = before; return 'storageFull'; }
  tell();
  return null;
}
export async function resetDemo() { localStorage.removeItem(KEY); await clearImages().catch(() => {}); await hydrate(); tell(); }

let watching = false;
/** Re-renders when data changes, here or in another tab. */
export function useStore(): { state: State | null; failed: boolean; retry: () => void } {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const [failed, setFailed] = useReducer((_: boolean, v: boolean) => v, false);
  const go = () => { setFailed(false); ready().then(bump as () => void, () => setFailed(true)); };
  useEffect(() => {
    listeners.add(bump as () => void); go();
    if (!watching) { watching = true; addEventListener('storage', (e) => { if (e.key === KEY && state) void hydrate().then(tell); }); }
    return () => { listeners.delete(bump as () => void); };
  }, []);
  return { state, failed, retry: go };
}
/** A random label for this browser, used to tell repeat scans apart. Holds nothing about the person. */
export function deviceId() {
  let d = localStorage.getItem('derndee-device');
  if (!d) localStorage.setItem('derndee-device', (d = crypto.randomUUID()));
  return d;
}
