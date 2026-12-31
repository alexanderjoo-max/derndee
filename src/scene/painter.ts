import { paint, type Layer } from './tiles';
/** Paints scenery away from the page, so nothing stutters while she walks. */
self.onmessage = ({ data }: MessageEvent<{ layer: Layer; i: number; q: number }>) => { const picture = paint(new OffscreenCanvas(1, 1), data.layer, data.i, data.q).transferToImageBitmap(); (self as unknown as Worker).postMessage({ ...data, picture }, [picture]); };
