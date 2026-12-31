import { useEffect, useState } from 'preact/hooks';
import { change, deviceId, useStore } from '../data/store';
import { recordScan } from '../data/actions';
import type { Campaign, Coupon } from '../domain/types';
import { page } from '../lib/paths';
import { MODE } from '../config/brand';
import { Gate, Qr, type Base } from './ui';

type Got = { campaign: Campaign; coupon?: Coupon; url?: string };

export default function Scan({ lang, m }: Base<'scan'>) {
  const { state, failed, retry } = useStore(), t = m.scan, [r, setR] = useState<Got | 'bad' | null>(null);
  useEffect(() => {
    if (!state || r) return;
    const code = new URLSearchParams(location.search).get('c') ?? '';
    let got = null as Got | null;
    const e = change((s) => { got = recordScan(s, code, { id: deviceId(), ua: navigator.userAgent }); });
    setR(e ? 'bad' : got);
    const url = !e && got?.url; if (url) setTimeout(() => location.replace(url), 900);
  }, [!!state]);
  if (!state || !r) return <Gate failed={failed} retry={retry} m={m} />;
  if (r === 'bad') return <div class="ask stack"><h1>{t.bad}</h1>{MODE === 'demo' && <p>{t.badDemo}</p>}<a class="btn" href={page(lang)}>{t.home}</a></div>;
  if (r.url) return <div class="ask stack"><h1>{t.going}</h1><p>{r.campaign.businessName}</p><a class="btn big" href={r.url} rel="noopener noreferrer">{t.open}</a></div>;
  const used = state.coupons.find((k) => k.id === r.coupon?.id)?.redeemedAt;
  return <div class="ask"><div class={`ticket ${used ? 'used' : ''}`}><p>{r.campaign.businessName}</p><h1>{r.campaign.headline}</h1><p>{r.campaign.offer}</p>{r.coupon && <><div class="my-qr"><Qr text={r.coupon.code} label={t.title} /></div><p>{used ? t.used : t.show}</p><p class="coupon-code" data-code={r.coupon.code}>{r.coupon.code.slice(0, 4)} {r.coupon.code.slice(4)}</p><p>{t.once}</p></>}</div></div>;
}
