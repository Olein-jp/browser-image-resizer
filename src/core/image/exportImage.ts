import { writeJpegDpi } from './dpi/writeJpegDpi';
import { writePngDpi } from './dpi/writePngDpi';

export type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

function blobToUint8Array(blob: Blob): Promise<Uint8Array> {
  return blob.arrayBuffer().then((buf) => new Uint8Array(buf));
}

async function canvasToBlob(canvas: HTMLCanvasElement, mimeType: ExportFormat, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('画像のエンコードに失敗しました'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

export async function exportImageWithDpi(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  dpi: number,
  jpegQuality: number,
): Promise<{ blob: Blob; dpiEmbedded: boolean }> {
  const quality = format === 'image/jpeg' || format === 'image/webp' ? jpegQuality : undefined;
  const rawBlob = await canvasToBlob(canvas, format, quality);

  if (format === 'image/png') {
    const bytes = await blobToUint8Array(rawBlob);
    const patched = writePngDpi(bytes, dpi);
    const copied = new Uint8Array(patched);
    return { blob: new Blob([copied], { type: 'image/png' }), dpiEmbedded: true };
  }

  if (format === 'image/jpeg') {
    const bytes = await blobToUint8Array(rawBlob);
    const patched = writeJpegDpi(bytes, dpi);
    const copied = new Uint8Array(patched);
    return { blob: new Blob([copied], { type: 'image/jpeg' }), dpiEmbedded: true };
  }

  return { blob: rawBlob, dpiEmbedded: false };
}
