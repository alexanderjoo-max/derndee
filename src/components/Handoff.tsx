import { useState } from 'preact/hooks';
import { brand } from '../config/brand';
import type { Messages } from '../lib/i18n';
/** Live build only: with no server, the person sends the details to the team themselves. */
export default function Handoff({ text, m, note }: { text: string; m: Pick<Messages, 'handoff'>; note?: string }) {
  const [copied, set] = useState(false), { email, lineId } = brand.support, h = m.handoff;
  return <div class="note good stack-s"><h3>{h.title}</h3><p>{h.text}</p>{note && <p>{note}</p>}<div class="row">
    {lineId && <a class="btn leaf" href={`https://line.me/R/oaMessage/${encodeURIComponent(lineId)}/?${encodeURIComponent(text)}`}>{h.line}</a>}
    {email && <a class="btn ink" href={`mailto:${email}?subject=${encodeURIComponent(brand.name)}&body=${encodeURIComponent(text)}`}>{h.email}</a>}
    <button class="btn plain" onClick={() => navigator.clipboard.writeText(text).then(() => set(true), () => {})}>{copied ? h.copied : h.copy}</button></div></div>;
}
