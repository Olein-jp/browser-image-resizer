import type { DecodedImage } from './decodeImage';

export function resizeContain(
  decoded: DecodedImage,
  targetWidth: number,
  targetHeight: number,
  background = '#ffffff',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2Dコンテキストを取得できませんでした');
  }

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  const scale = Math.min(targetWidth / decoded.width, targetHeight / decoded.height);
  const drawWidth = Math.max(1, Math.round(decoded.width * scale));
  const drawHeight = Math.max(1, Math.round(decoded.height * scale));
  const dx = Math.floor((targetWidth - drawWidth) / 2);
  const dy = Math.floor((targetHeight - drawHeight) / 2);

  ctx.drawImage(decoded.source, dx, dy, drawWidth, drawHeight);
  return canvas;
}
