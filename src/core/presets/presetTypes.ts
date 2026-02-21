export type ResizeMode = 'longEdge' | 'widthHeight';
export type OutputFormat = 'auto' | 'png' | 'jpeg' | 'webp';
export type AspectMode = 'contain' | 'cover';

export type Preset = {
  id: string;
  name: string;
  mode: ResizeMode;
  longEdgePx?: number;
  widthPx?: number;
  heightPx?: number;
  dpi: number;
  outputFormat: OutputFormat;
  aspectMode: AspectMode;
  jpegQuality?: number;
};

export type ResolvedSettings = {
  mode: ResizeMode;
  width: number;
  height: number;
  dpi: number;
  outputFormat: OutputFormat;
  aspectMode: AspectMode;
  jpegQuality: number;
};
