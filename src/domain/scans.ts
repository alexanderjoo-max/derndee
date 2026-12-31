import type { Scan } from './types';
import { pointKm } from './geo';

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|line-poker|curl|wget|python|headless|monitor/i;
export const isBot = (ua: string) => !ua.trim() || BOTS.test(ua);

export function scanTotals(scans: Scan[]) {
  const real = scans.filter((s) => !s.bot);
  return { total: real.length, unique: new Set(real.map((s) => s.campaignId + s.deviceId)).size, bots: scans.length - real.length };
}

export const LIMITS = { spike: 20, spikeMinutes: 10, repeat: 5, farKm: 5 };
export type Flag = { kind: 'spike' | 'repeat' | 'far'; code: string; walkerId: string; n: number };

/** Signals for a person to look at. They never change a walker's pay. */
export function fraudFlags(scans: Scan[], centers: Record<string, [number, number]>): Flag[] {
  const flags: Flag[] = [];
  const byCode = new Map<string, Scan[]>();
  for (const s of scans) if (!s.bot) byCode.set(s.code, [...(byCode.get(s.code) ?? []), s]);
  for (const [code, list] of byCode) {
    const walkerId = list[0].walkerId;
    const times = list.map((s) => Date.parse(s.at)).sort((a, b) => a - b);
    let peak = 0;
    for (let i = 0, j = 0; i < times.length; i++) {
      while (times[i] - times[j] > LIMITS.spikeMinutes * 60_000) j++;
      peak = Math.max(peak, i - j + 1);
    }
    if (peak >= LIMITS.spike) flags.push({ kind: 'spike', code, walkerId, n: peak });
    const devices = new Map<string, number>();
    for (const s of list) devices.set(s.deviceId, (devices.get(s.deviceId) ?? 0) + 1);
    const most = Math.max(...devices.values());
    if (most >= LIMITS.repeat) flags.push({ kind: 'repeat', code, walkerId, n: most });
    const home = centers[code];
    const far = home ? list.filter((s) => s.point && pointKm(home, [s.point.lng, s.point.lat]) > LIMITS.farKm).length : 0;
    if (far) flags.push({ kind: 'far', code, walkerId, n: far });
  }
  return flags;
}
