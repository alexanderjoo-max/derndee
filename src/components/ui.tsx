import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import QRCode from 'qrcode';
import type { Lang } from '../domain/types';
import type { Messages } from '../lib/i18n';
import { loadImage, saveImage } from '../data/images';
import Icon from './Icon';

/** Every screen receives its language and only the message groups it needs. */
export interface Base<K extends keyof Messages> { lang: Lang; m: Pick<Messages, K | 'common' | 'errors'> }

export const Err = ({ code, m }: { code: string | null; m: Pick<Messages, 'errors' | 'common'> }) =>
  <p class="error" role="alert">{code ? (code === 'storageFull' ? m.common.storageFull : (m.errors as Record<string, string>)[code] ?? m.errors.generic) : ''}</p>;

export function Gate({ failed, retry, m }: { failed: boolean; retry: () => void; m: Pick<Messages, 'common'> }) {
  return <div class="wrap" style={{ paddingBlock: '3rem' }} role="status">{failed ? <div class="stack"><p>{m.common.loadError}</p><p><button class="btn" onClick={retry}>{m.common.retry}</button></p></div> : <p class="muted">{m.common.loading}</p>}</div>;
}

export function Dialog({ title, close, children, m }: { title: string; close: () => void; children: ComponentChildren; m: Pick<Messages, 'common'> }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} class="dialog" aria-label={title} onClose={close} onClick={(e) => e.target === ref.current && close()}>
    <div class="stack"><div class="row between"><h2>{title}</h2><button class="round" aria-label={m.common.close} onClick={close}><Icon name="close" /></button></div>{children}</div>
  </dialog>;
}

/** Asks before anything that cannot be undone. */
export function Sure({ ask, yes, no, run, children, cls = 'link' }: { ask: string; yes: string; no: string; run: () => void; children: ComponentChildren; cls?: string }) {
  const [open, set] = useState(false);
  return open ? <div class="note stack-s" role="alertdialog" aria-label={ask}><p>{ask}</p><div class="row"><button class="btn ink" onClick={() => { set(false); run(); }}>{yes}</button><button class="btn plain" onClick={() => set(false)}>{no}</button></div></div>
    : <button class={cls} onClick={() => set(true)}>{children}</button>;
}

/** Reads a step aloud with the phone's own voice. Recorded files can replace this later. */
export function Listen({ text, lang, m }: { text: string; lang: Lang; m: Pick<Messages, 'common'> }) {
  const [on, set] = useState(false);
  useEffect(() => { set(false); return () => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); }; }, [text]);
  if (typeof speechSynthesis === 'undefined') return null;
  const play = () => {
    speechSynthesis.cancel();
    if (on) return set(false);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'th' ? 'th-TH' : 'en-GB'; u.rate = 0.9; u.onend = u.onerror = () => set(false);
    const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').startsWith(lang)); if (v) u.voice = v;
    speechSynthesis.speak(u); set(true);
  };
  return <button class="btn plain listen" type="button" onClick={play} aria-pressed={on}><Icon name={on ? 'stop' : 'sound'} />{on ? m.common.stop : m.common.listen}</button>;
}

export function useImage(id?: string) {
  const [url, set] = useState<string>();
  useEffect(() => {
    let u: string | undefined, off = false;
    set(undefined);
    if (id) loadImage(id).then((b) => { if (b && !off) set((u = URL.createObjectURL(b))); }).catch(() => {});
    return () => { off = true; if (u) URL.revokeObjectURL(u); };
  }, [id]);
  return url;
}
export const Img = ({ id, alt, cls }: { id?: string; alt: string; cls?: string }) => { const u = useImage(id); return u ? <img src={u} alt={alt} class={cls} /> : null; };

export function PickImage({ label, icon = 'camera', onDone, onError, capture, cls = 'btn plain' }: { label: string; icon?: string; onDone: (id: string) => void; onError: (code: string | null) => void; capture?: boolean; cls?: string }) {
  return <label class={`${cls} pick`}><Icon name={icon} />{label}
    <input type="file" class="sr" accept="image/jpeg,image/png,image/webp" capture={capture ? 'environment' : undefined} onChange={async (e) => {
      const el = e.currentTarget, f = el.files?.[0]; if (!f) return;
      try { onError(null); onDone(await saveImage(f)); } catch { onError('file'); } finally { el.value = ''; }
    }} /></label>;
}

export function Qr({ text, label }: { text: string; label: string }) {
  const q = QRCode.create(text, { errorCorrectionLevel: 'M' }).modules, n = q.size;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return <svg class="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label={label} shape-rendering="crispEdges"><rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#fff" /><path d={d} fill="#1F1B3A" /></svg>;
}

export const Days = ({ value, set, names, long, label }: { value: number[]; set: (d: number[]) => void; names: string[]; long: string[]; label: string }) =>
  <div class="chips days" role="group" aria-label={label}>{[1, 2, 3, 4, 5, 6, 0].map((d) => <button type="button" class="chip" key={d} aria-label={long[d]} aria-pressed={value.includes(d)} onClick={() => set(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort())}>{names[d]}</button>)}</div>;

export function download(name: string, text: string, type: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/** One reading, only when asked. Never follows anyone. */
export const whereAmI = () => new Promise<{ lat: number; lng: number; accuracy: number } | undefined>((ok) => {
  if (!navigator.geolocation) return ok(undefined);
  navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }), () => ok(undefined), { timeout: 8000, maximumAge: 60000, enableHighAccuracy: true });
});
