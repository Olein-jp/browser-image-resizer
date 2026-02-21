export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(1)} ${units[idx]}`;
}

export function formatPrintSize(widthPx: number, heightPx: number, dpi: number): string {
  const widthIn = widthPx / dpi;
  const heightIn = heightPx / dpi;
  const widthMm = widthIn * 25.4;
  const heightMm = heightIn * 25.4;
  return `${widthIn.toFixed(2)} x ${heightIn.toFixed(2)} in / ${widthMm.toFixed(1)} x ${heightMm.toFixed(1)} mm`;
}
