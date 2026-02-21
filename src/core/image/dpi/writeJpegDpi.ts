function createJfifApp0Segment(dpi: number): Uint8Array {
  const density = Math.max(1, Math.min(65535, Math.round(dpi)));
  const segment = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01,
    0x01,
    (density >> 8) & 0xff,
    density & 0xff,
    (density >> 8) & 0xff,
    density & 0xff,
    0x00, 0x00,
  ]);
  return segment;
}

function patchExistingJfif(data: Uint8Array, offset: number, dpi: number): boolean {
  if (offset + 18 > data.length) return false;
  if (
    data[offset + 4] !== 0x4a ||
    data[offset + 5] !== 0x46 ||
    data[offset + 6] !== 0x49 ||
    data[offset + 7] !== 0x46 ||
    data[offset + 8] !== 0x00
  ) {
    return false;
  }

  const density = Math.max(1, Math.min(65535, Math.round(dpi)));
  data[offset + 11] = 0x01;
  data[offset + 12] = (density >> 8) & 0xff;
  data[offset + 13] = density & 0xff;
  data[offset + 14] = (density >> 8) & 0xff;
  data[offset + 15] = density & 0xff;
  return true;
}

function concatArrays(a: Uint8Array, b: Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

export function writeJpegDpi(jpegData: Uint8Array, dpi: number): Uint8Array {
  if (jpegData.length < 4 || jpegData[0] !== 0xff || jpegData[1] !== 0xd8) {
    throw new Error('JPEGデータの形式が不正です');
  }

  const mutable = new Uint8Array(jpegData);
  let offset = 2;

  while (offset + 4 <= mutable.length) {
    if (mutable[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = mutable[offset + 1];
    if (marker === 0xda || marker === 0xd9) {
      break;
    }

    if (offset + 4 > mutable.length) {
      break;
    }

    const length = (mutable[offset + 2] << 8) | mutable[offset + 3];
    if (length < 2 || offset + 2 + length > mutable.length) {
      break;
    }

    if (marker === 0xe0 && patchExistingJfif(mutable, offset, dpi)) {
      return mutable;
    }

    offset += 2 + length;
  }

  const app0 = createJfifApp0Segment(dpi);
  return concatArrays(concatArrays(mutable.slice(0, 2), app0), mutable.slice(2));
}
