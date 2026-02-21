const MIME_EXTENSION: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

export function extensionForMime(mime: string): string {
  return MIME_EXTENSION[mime] ?? 'bin';
}

export function buildOutputName(inputName: string, suffix: string, ext: string): string {
  const idx = inputName.lastIndexOf('.');
  const base = idx > 0 ? inputName.slice(0, idx) : inputName;
  const safeBase = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${safeBase}_${suffix}.${ext}`;
}
