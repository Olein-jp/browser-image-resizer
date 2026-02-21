import type { Preset } from './presetTypes';

export const defaultPresets: Preset[] = [
  {
    id: 'ogp-1200x630-72',
    name: 'OGP 1200x630 (72dpi)',
    mode: 'widthHeight',
    widthPx: 1200,
    heightPx: 630,
    dpi: 72,
    outputFormat: 'jpeg',
    aspectMode: 'contain',
    jpegQuality: 0.9,
  },
  {
    id: 'print-a4-longedge-3508-300',
    name: 'A4 long edge 3508px (300dpi)',
    mode: 'longEdge',
    longEdgePx: 3508,
    dpi: 300,
    outputFormat: 'png',
    aspectMode: 'contain',
    jpegQuality: 0.9,
  },
  {
    id: 'square-1080-72',
    name: 'Square 1080x1080 (72dpi)',
    mode: 'widthHeight',
    widthPx: 1080,
    heightPx: 1080,
    dpi: 72,
    outputFormat: 'jpeg',
    aspectMode: 'contain',
    jpegQuality: 0.9,
  },
];
