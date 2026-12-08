import { isStudentGeneratedDataset } from './studentGeneratedDatasets';

export default function MissionDatasetOriginBadge({
  dataset,
  generated = isStudentGeneratedDataset(dataset),
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md px-2 py-1 text-xs font-medium ${generated ? 'bg-soft-blue text-primary' : 'bg-background text-muted'}`}
    >
      {generated ? '연계 데이터' : '제공 데이터'}
    </span>
  );
}
