import type { JobItem } from '../core/jobs/jobTypes';
import { formatBytes, formatPrintSize } from '../utils/bytes';
import { ProgressBadge } from './ProgressBadge';

type Props = {
  item: JobItem;
  onDownload: (id: string) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
};

export function JobCard({ item, onDownload, onRemove, onRetry }: Props): JSX.Element {
  return (
    <article className="jobCard">
      <header>
        <h3>{item.file.name}</h3>
        <ProgressBadge status={item.status} />
      </header>

      <div className="meta">
        <p>入力: {item.input ? `${item.input.width}x${item.input.height}px / ${item.input.type}` : item.file.type}</p>
        <p>入力サイズ: {formatBytes(item.file.size)}</p>

        {item.output.blob ? (
          <>
            <p>出力: {item.output.width}x{item.output.height}px / {item.output.type}</p>
            <p>出力サイズ: {item.output.sizeBytes ? formatBytes(item.output.sizeBytes) : '-'}</p>
            <p>dpi: {item.output.dpi} ({item.output.dpiEmbedded ? '埋め込み済み' : '表示のみ'})</p>
            {item.output.width && item.output.height && item.output.dpi ? (
              <p>推定印刷サイズ: {formatPrintSize(item.output.width, item.output.height, item.output.dpi)}</p>
            ) : null}
          </>
        ) : null}

        {item.errorMessage ? <p className="error">{item.errorMessage}</p> : null}
      </div>

      <div className="actions">
        <button type="button" onClick={() => onDownload(item.id)} disabled={item.status !== 'done'}>
          個別DL
        </button>
        <button type="button" onClick={() => onRetry(item.id)} disabled={item.status !== 'error'}>
          リトライ
        </button>
        <button type="button" onClick={() => onRemove(item.id)}>
          削除
        </button>
      </div>
    </article>
  );
}
