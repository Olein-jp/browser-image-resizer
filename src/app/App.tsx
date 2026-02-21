import { useMemo, useState } from 'react';
import JSZip from 'jszip';
import { DropZone } from '../components/DropZone';
import { JobList } from '../components/JobList';
import { SettingsPanel, type SettingsForm } from '../components/SettingsPanel';
import type { JobItem } from '../core/jobs/jobTypes';
import { processJob } from '../core/jobs/jobRunner';
import { defaultPresets } from '../core/presets/defaultPresets';
import type { Preset, ResolvedSettings } from '../core/presets/presetTypes';
import { createId } from '../utils/id';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_FILE_COUNT = 50;
const MAX_TOTAL_PIXELS = 80_000_000;
const SUPPORTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return createImageBitmap(file).then((bitmap) => {
    const result = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return result;
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function resolveSettings(
  form: SettingsForm,
  presets: Preset[],
  sourceWidth: number,
  sourceHeight: number,
): ResolvedSettings {
  const preset = presets.find((p) => p.id === form.presetId);
  const resizeMode = form.sourceMode === 'preset' ? (preset?.mode ?? 'longEdge') : form.resizeMode;
  const dpi = clamp(Math.round(form.sourceMode === 'preset' ? (preset?.dpi ?? form.dpi) : form.dpi), 1, 1200);
  const jpegQuality = clamp(form.jpegQuality, 0.6, 1);

  let width = 0;
  let height = 0;

  if (resizeMode === 'longEdge') {
    const longEdgeRaw = form.sourceMode === 'preset' ? (preset?.longEdgePx ?? form.longEdgePx) : form.longEdgePx;
    const longEdge = clamp(Math.round(longEdgeRaw), 1, 20000);
    if (sourceWidth >= sourceHeight) {
      width = longEdge;
      height = Math.max(1, Math.round((sourceHeight * longEdge) / sourceWidth));
    } else {
      height = longEdge;
      width = Math.max(1, Math.round((sourceWidth * longEdge) / sourceHeight));
    }
  } else {
    const targetWidthRaw = form.sourceMode === 'preset' ? (preset?.widthPx ?? form.widthPx) : form.widthPx;
    const targetHeightRaw = form.sourceMode === 'preset' ? (preset?.heightPx ?? form.heightPx) : form.heightPx;
    width = clamp(Math.round(targetWidthRaw), 1, 20000);
    height = clamp(Math.round(targetHeightRaw), 1, 20000);
  }

  return {
    mode: resizeMode,
    width,
    height,
    dpi,
    outputFormat: form.outputFormat,
    aspectMode: form.aspectMode,
    jpegQuality,
  };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function revokeOutputUrl(item: JobItem): void {
  if (item.output.url) {
    URL.revokeObjectURL(item.output.url);
  }
}

export function App(): JSX.Element {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [liveMessage, setLiveMessage] = useState('');
  const [settings, setSettings] = useState<SettingsForm>({
    sourceMode: 'preset',
    presetId: defaultPresets[0].id,
    resizeMode: 'longEdge',
    longEdgePx: 1200,
    widthPx: 1200,
    heightPx: 630,
    dpi: 72,
    outputFormat: 'auto',
    aspectMode: 'contain',
    jpegQuality: 0.9,
  });

  const totalPixels = useMemo(
    () => jobs.reduce((sum, item) => sum + (item.input ? item.input.width * item.input.height : 0), 0),
    [jobs],
  );

  const onAddFiles = async (files: File[]) => {
    let count = jobs.length;
    let pixels = totalPixels;
    const nextItems: JobItem[] = [];

    for (const file of files) {
      if (count >= MAX_FILE_COUNT) {
        setLiveMessage(`最大枚数は${MAX_FILE_COUNT}枚です。`);
        break;
      }

      if (!SUPPORTED_TYPES.has(file.type)) {
        nextItems.push({
          id: createId('job'),
          file,
          output: {},
          status: 'error',
          errorMessage: '未対応形式です（PNG/JPEG/WebPのみ）。',
        });
        continue;
      }

      if (file.size > MAX_FILE_BYTES) {
        nextItems.push({
          id: createId('job'),
          file,
          output: {},
          status: 'error',
          errorMessage: `1ファイル上限（20MB）を超えています。`,
        });
        continue;
      }

      try {
        const { width, height } = await getImageDimensions(file);
        const filePixels = width * height;
        if (pixels + filePixels > MAX_TOTAL_PIXELS) {
          setLiveMessage(`合計ピクセル上限（${MAX_TOTAL_PIXELS / 1_000_000}MP）を超えるため追加を拒否しました。`);
          continue;
        }

        pixels += filePixels;
        count += 1;

        nextItems.push({
          id: createId('job'),
          file,
          status: 'queued',
          output: {},
          input: {
            name: file.name,
            type: file.type,
            sizeBytes: file.size,
            width,
            height,
          },
        });
      } catch {
        nextItems.push({
          id: createId('job'),
          file,
          output: {},
          status: 'error',
          errorMessage: '画像デコードに失敗しました。',
        });
      }
    }

    if (nextItems.length > 0) {
      setJobs((prev) => [...prev, ...nextItems]);
    }
  };

  const onStart = async () => {
    if (isProcessing) return;

    const queued = jobs.filter((item) => item.status === 'queued');
    if (queued.length === 0) {
      setLiveMessage('変換対象がありません。');
      return;
    }

    setIsProcessing(true);
    setLiveMessage(`変換開始: ${queued.length}件`);

    for (const target of queued) {
      setJobs((prev) =>
        prev.map((item) =>
          item.id === target.id
            ? {
                ...item,
                status: 'processing',
                errorMessage: undefined,
              }
            : item,
        ),
      );

      try {
        const inputWidth = target.input?.width ?? 1;
        const inputHeight = target.input?.height ?? 1;
        const resolved = resolveSettings(settings, defaultPresets, inputWidth, inputHeight);
        const result = await processJob(target, resolved);
        const url = result.output.blob ? URL.createObjectURL(result.output.blob) : undefined;

        setJobs((prev) =>
          prev.map((item) => {
            if (item.id !== target.id) return item;
            revokeOutputUrl(item);
            return {
              ...item,
              status: 'done',
              input: result.input,
              settingsApplied: result.settingsApplied,
              output: {
                ...result.output,
                url,
              },
              errorMessage: undefined,
            };
          }),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : '変換に失敗しました';
        setJobs((prev) =>
          prev.map((item) =>
            item.id === target.id
              ? {
                  ...item,
                  status: 'error',
                  errorMessage: message,
                }
              : item,
          ),
        );
      }
    }

    setIsProcessing(false);
    setLiveMessage('変換が完了しました。');
  };

  const onDownload = (id: string) => {
    const item = jobs.find((job) => job.id === id);
    if (!item?.output.blob || !item.output.name) return;
    triggerDownload(item.output.blob, item.output.name);
  };

  const onRetry = (id: string) => {
    setJobs((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        revokeOutputUrl(item);
        return {
          ...item,
          status: 'queued',
          output: {},
          errorMessage: undefined,
        };
      }),
    );
  };

  const onRemove = (id: string) => {
    setJobs((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) revokeOutputUrl(target);
      return prev.filter((item) => item.id !== id);
    });
  };

  const onClearAll = () => {
    jobs.forEach(revokeOutputUrl);
    setJobs([]);
    setLiveMessage('一覧をクリアしました。');
  };

  const onDownloadZip = async () => {
    const doneItems = jobs.filter((item) => item.status === 'done' && item.output.blob && item.output.name);
    if (doneItems.length === 0) return;

    try {
      const zip = new JSZip();
      doneItems.forEach((item) => {
        if (item.output.blob && item.output.name) {
          zip.file(item.output.name, item.output.blob);
        }
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      triggerDownload(blob, 'resized-images.zip');
    } catch {
      setLiveMessage('ZIP生成に失敗しました。個別DLは可能です。');
    }
  };

  return (
    <main className="container">
      <header className="panel">
        <h1>Browser Image Resizer</h1>
        <p>画像はブラウザ内で処理され、サーバーにアップロードされません。</p>
        <p>注意: EXIF等のメタデータは保持しません。位置情報も引き継ぎません。</p>
      </header>

      <DropZone onFilesSelected={onAddFiles} />

      <SettingsPanel presets={defaultPresets} value={settings} onChange={setSettings} onStart={onStart} disabled={isProcessing} />

      <JobList
        items={jobs}
        onDownload={onDownload}
        onRemove={onRemove}
        onRetry={onRetry}
        onDownloadZip={onDownloadZip}
        onClearAll={onClearAll}
      />

      <footer className="panel footer">
        <small>対応入力: PNG / JPEG / WebP。PNG/JPEGのみdpiメタデータを埋め込みます。</small>
      </footer>

      <div aria-live="polite" className="srOnly">
        {liveMessage}
      </div>
    </main>
  );
}
