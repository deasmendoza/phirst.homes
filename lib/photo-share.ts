/**
 * Copy or save a house model's pictures, for answering inquiries.
 *
 * A browser can put only ONE picture on the clipboard at a time, so "copy" joins
 * every picture of the group into one image (a neat grid on white) that pastes
 * straight into Messenger. "Download" saves each picture as its own JPG.
 */

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make the picture'))), type, quality),
  );
}

/** Draws `img` inside the box, whole (no cropping), centred. */
function drawContain(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** All the pictures in one PNG: 1 column for one picture, 2 for up to 6, 3 for more. */
export async function collage(srcs: string[]): Promise<Blob> {
  const imgs = await Promise.all(srcs.map(load));
  const cols = imgs.length <= 1 ? 1 : imgs.length <= 6 ? 2 : 3;
  const rows = Math.ceil(imgs.length / cols);
  const cellW = cols === 1 ? 1400 : cols === 2 ? 900 : 700;
  const cellH = Math.round(cellW / 1.5);
  const gap = 12;
  const canvas = document.createElement('canvas');
  canvas.width = cols * cellW + (cols + 1) * gap;
  canvas.height = rows * cellH + (rows + 1) * gap;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  imgs.forEach((img, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    drawContain(ctx, img, gap + c * (cellW + gap), gap + r * (cellH + gap), cellW, cellH);
  });
  return toBlob(canvas, 'image/png');
}

/** Puts one picture made of all `srcs` on the clipboard. Throws if the browser refuses. */
export async function copyPictures(srcs: string[]): Promise<void> {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('no-clipboard');
  // The blob is passed as a promise so Safari still counts it as part of the click.
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': collage(srcs) })]);
}

/** Saves each picture as a JPG named like "Alora - Exterior 1.jpg". */
export async function downloadPictures(items: { src: string; name: string }[]): Promise<void> {
  for (const it of items) {
    const img = await load(it.src);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const url = URL.createObjectURL(await toBlob(canvas, 'image/jpeg', 0.92));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${it.name}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    await new Promise((r) => setTimeout(r, 250));
  }
}
