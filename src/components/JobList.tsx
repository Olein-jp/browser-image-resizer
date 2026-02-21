import type { JobItem } from '../core/jobs/jobTypes';
import { JobCard } from './JobCard';

type Props = {
  items: JobItem[];
  onDownload: (id: string) => void;
  onRemove: (id: string) => void;
  onRetry: (id: string) => void;
  onDownloadZip: () => void;
  onClearAll: () => void;
};

export function JobList({ items, onDownload, onRemove, onRetry, onDownloadZip, onClearAll }: Props): JSX.Element {
  const doneCount = items.filter((item) => item.status === 'done').length;

  return (
    <section className="panel">
      <div className="listHeader">
        <h2>変換結果</h2>
        <div className="bulkActions">
          <button type="button" onClick={onDownloadZip} disabled={doneCount === 0}>
            ZIP一括DL ({doneCount})
          </button>
          <button type="button" onClick={onClearAll} disabled={items.length === 0}>
            全削除
          </button>
        </div>
      </div>

      <div className="jobList">
        {items.length === 0 ? <p className="empty">画像を追加するとここに表示されます。</p> : null}
        {items.map((item) => (
          <JobCard key={item.id} item={item} onDownload={onDownload} onRemove={onRemove} onRetry={onRetry} />
        ))}
      </div>
    </section>
  );
}
