const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concatUint8Arrays(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function createPhysChunk(dpi: number): Uint8Array {
  const ppm = Math.max(1, Math.round(dpi * 39.3700787402));
  const data = new Uint8Array(9);
  const dv = new DataView(data.buffer);
  dv.setUint32(0, ppm);
  dv.setUint32(4, ppm);
  dv.setUint8(8, 1);

  const type = new TextEncoder().encode('pHYs');
  const crcInput = concatUint8Arrays([type, data]);
  const crc = crc32(crcInput);

  const chunk = new Uint8Array(4 + 4 + data.length + 4);
  const cDv = new DataView(chunk.buffer);
  cDv.setUint32(0, data.length);
  chunk.set(type, 4);
  chunk.set(data, 8);
  cDv.setUint32(8 + data.length, crc);
  return chunk;
}

export function writePngDpi(pngData: Uint8Array, dpi: number): Uint8Array {
  if (pngData.length < 8 || !PNG_SIGNATURE.every((v, i) => pngData[i] === v)) {
    throw new Error('PNGデータの形式が不正です');
  }

  const chunks: Uint8Array[] = [];
  chunks.push(pngData.slice(0, 8));

  let offset = 8;
  let inserted = false;

  while (offset + 8 <= pngData.length) {
    const dv = new DataView(pngData.buffer, pngData.byteOffset + offset);
    const length = dv.getUint32(0);
    const typeStart = offset + 4;
    const typeEnd = typeStart + 4;
    const chunkEnd = offset + 12 + length;

    if (chunkEnd > pngData.length) {
      throw new Error('PNGチャンクが破損しています');
    }

    const type = new TextDecoder().decode(pngData.slice(typeStart, typeEnd));
    if (type === 'IEND' && !inserted) {
      chunks.push(createPhysChunk(dpi));
      inserted = true;
    }

    if (type !== 'pHYs') {
      chunks.push(pngData.slice(offset, chunkEnd));
    }

    offset = chunkEnd;
    if (type === 'IEND') {
      break;
    }
  }

  return concatUint8Arrays(chunks);
}
