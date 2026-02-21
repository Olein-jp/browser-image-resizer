import type { ResolvedSettings } from '../presets/presetTypes';

export type JobStatus = 'queued' | 'processing' | 'done' | 'error';

export type JobInput = {
  name: string;
  type: string;
  sizeBytes: number;
  width: number;
  height: number;
};

export type JobOutput = {
  blob?: Blob;
  url?: string;
  name?: string;
  type?: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  dpi?: number;
  dpiEmbedded?: boolean;
};

export type JobItem = {
  id: string;
  file: File;
  input?: JobInput;
  settingsApplied?: ResolvedSettings;
  output: JobOutput;
  status: JobStatus;
  errorMessage?: string;
};
