import type { JobStatus } from '../core/jobs/jobTypes';

type Props = {
  status: JobStatus;
};

const STATUS_LABEL: Record<JobStatus, string> = {
  queued: '待機中',
  processing: '処理中',
  done: '完了',
  error: '失敗',
};

export function ProgressBadge({ status }: Props): JSX.Element {
  return <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>;
}
