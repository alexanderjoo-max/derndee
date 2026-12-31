import { asset } from '../lib/paths';
import { useEffect, useRef, useState } from 'preact/hooks';
import { change, read, useStore } from '../data/store';
import { findCoupon, redeem, RuleError } from '../data/actions';
import { cleanCode } from '../domain/validate';
import Icon from './Icon';
import { Err, Gate, type Base } from './ui';

export default function Redeem({ lang, m }: Base<'redeem'>) {
  const { state, failed, retry } = useStore(), t = m.redeem; void lang;
  const [code, setCode] = useState(''), [good, setGood] = useState<string | null>(null), [err, setErr] = useState<string | null>(null), [done, setDone] = useState(false), [cam, setCam] = useState(false), [noCam, setNoCam] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const check = (raw: string) => { setErr(null); setGood(null); try { const k = findCoupon(read(), raw); if (k.redeemedAt) throw new RuleError('usedCoupon'); setGood(read().campaigns.find((c) => c.id === k.campaignId)!.headline); setCode(k.code); } catch (e) { setErr((e as RuleError).code ?? 'generic'); } };
  useEffect(() => {
    if (!cam) return;
    let stream: MediaStream | undefined, off = false;
    (async () => {
      try {
        const D = (window as any).BarcodeDetector; if (!D) throw 0;
        const find = new D({ formats: ['qr_code'] }); stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (off) return stream.getTracks().forEach((x) => x.stop());
        const v = video.current!; v.srcObject = stream; await v.play();
        while (!off) { const [hit] = await find.detect(v); if (hit) { check(cleanCode(hit.rawValue)); setCam(false); return; } await new Promise((r) => setTimeout(r, 250)); }
      } catch { setCam(false); setNoCam(true); }
    })();
    return () => { off = true; stream?.getTracks().forEach((x) => x.stop()); };
  }, [cam]);
  if (!state) return <Gate failed={failed} retry={retry} m={m} />;
  if (done) return <div class="ask stack"><img class="cheer" src={asset('scenes/thanks.webp')} alt="" width="840" height="520" /><h1>{t.done}</h1><button class="btn big" onClick={() => { setDone(false); setCode(''); setGood(null); }}>{t.another}</button></div>;
  return <div class="ask stack"><h1>{t.title}</h1><p class="lead">{t.lead}</p>
    <form class="stack" onSubmit={(e) => { e.preventDefault(); check(code); }}><div class="field"><label for="cc">{t.code}</label><input id="cc" class="code-in" autocomplete="off" autocapitalize="characters" spellcheck={false} value={code} onInput={(e) => { setCode(e.currentTarget.value.toUpperCase()); setGood(null); setErr(null); }} /></div>
      <Err code={err} m={m} />{!good && <div class="row"><button class="btn big grow" disabled={cleanCode(code).length < 8}>{t.check}</button><button type="button" class="btn plain big" onClick={() => { setNoCam(false); setCam(!cam); }}><Icon name="camera" />{t.camera}</button></div>}</form>
    {cam && <video ref={video} muted playsInline class="cam" />}{noCam && <p class="note">{t.cameraFail}</p>}
    {good && <div class="note good stack" role="status"><p><b>{t.good}</b></p><h2>{good}</h2><button class="btn leaf big wide" onClick={() => { const e = change((s) => void redeem(s, code)); setErr(e); if (!e) setDone(true); }}>{t.confirm}</button></div>}</div>;
}
