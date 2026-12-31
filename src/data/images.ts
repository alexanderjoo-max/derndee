/** Pictures live in IndexedDB. Everything goes through a canvas first, which drops all photo metadata, including GPS. */
const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('derndee-images', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('img');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try { return await new Promise<T>((ok, no) => { const r = f(db.transaction('img', mode).objectStore('img')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
  finally { db.close(); }
}
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export async function saveImage(file: File, maxSide = 1200): Promise<string> {
  if (!TYPES.includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error('file');
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { throw new Error('file'); }
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('file'))), 'image/jpeg', 0.82));
  const id = `img_${Date.now()}_${crypto.randomUUID()}`;
  await tx('readwrite', (s) => s.put(blob, id));
  return id;
}
export const loadImage = (id: string) => tx<Blob | undefined>('readonly', (s) => s.get(id));
export const deleteImages = async (ids: string[]) => { for (const id of ids) await tx('readwrite', (s) => s.delete(id)); };
export const clearImages = () => tx('readwrite', (s) => s.clear());
/** Deletes pictures nothing points to any more, such as replaced artwork. Leaves the last day alone in case a form is still open. */
export async function tidyImages(inUse: string, now = Date.now()) {
  const keys = (await tx<IDBValidKey[]>('readonly', (s) => s.getAllKeys())).map(String);
  await deleteImages(keys.filter((k) => !inUse.includes(k) && now - (Number(k.split('_')[1]) || 0) > 86400_000));
}
