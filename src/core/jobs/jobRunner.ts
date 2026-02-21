import { decodeImage } from '../image/decodeImage';
import { exportImageWithDpi, type ExportFormat } from '../image/exportImage';
import { resizeContain } from '../image/resizeContain';
import { resizeCoverCrop } from '../image/resizeCoverCrop';
import type { JobItem, JobOutput } from './jobTypes';
import type { OutputFormat, ResolvedSettings } from '../presets/presetTypes';
import { buildOutputName, extensionForMime } from '../../utils/filename';

function resolveOutputMime(inputType: string, outputFormat: OutputFormat): ExportFormat {
  if (outputFormat === 'auto') {
    if (inputType === 'image/png' || inputType === 'image/jpeg' || inputType === 'image/webp') {
      return inputType;
    }
    return 'image/png';
  }

  if (outputFormat === 'png') return 'image/png';
  if (outputFormat === 'jpeg') return 'image/jpeg';
  return 'image/webp';
}

export async function processJob(
  item: JobItem,
  settings: ResolvedSettings,
): Promise<{ input: JobItem['input']; output: JobOutput; settingsApplied: ResolvedSettings }> {
  const decoded = await decodeImage(item.file);

  const canvas =
    settings.aspectMode === 'cover'
      ? resizeCoverCrop(decoded, settings.width, settings.height)
      : resizeContain(decoded, settings.width, settings.height, '#ffffff');

  const outputMime = resolveOutputMime(item.file.type, settings.outputFormat);
  const { blob, dpiEmbedded } = await exportImageWithDpi(canvas, outputMime, settings.dpi, settings.jpegQuality);
  const extension = extensionForMime(outputMime);
  const outputName = buildOutputName(item.file.name, `${settings.width}x${settings.height}_${settings.dpi}dpi`, extension);

  return {
    input: {
      name: item.file.name,
      type: item.file.type,
      sizeBytes: item.file.size,
      width: decoded.width,
      height: decoded.height,
    },
    settingsApplied: settings,
    output: {
      blob,
      name: outputName,
      type: outputMime,
      sizeBytes: blob.size,
      width: settings.width,
      height: settings.height,
      dpi: settings.dpi,
      dpiEmbedded,
    },
  };
}
