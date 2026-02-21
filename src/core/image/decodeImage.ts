export type DecodedImage = {
  width: number;
  height: number;
  source: CanvasImageSource;
};

const hasCreateImageBitmap = typeof createImageBitmap !== 'undefined';

export async function decodeImage(file: File): Promise<DecodedImage> {
  if (hasCreateImageBitmap) {
    const bitmap = await createImageBitmap(file);
    return { width: bitmap.width, height: bitmap.height, source: bitmap };
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('画像を読み込めませんでした'));
      image.src = url;
    });

    return { width: img.naturalWidth, height: img.naturalHeight, source: img };
  } finally {
    URL.revokeObjectURL(url);
  }
}
