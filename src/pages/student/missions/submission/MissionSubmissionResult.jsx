import { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import { primaryButtonClass } from '../../../../components/buttons/buttonStyles';
import { toast } from 'sonner';
import MissionSubmissionEmptyState from './MissionSubmissionEmptyState';
import { formatSubmissionDate } from './missionSubmission';
import { submissionArtifactSections } from './submissionArtifacts';
import SubmissionArtifactContent from './SubmissionArtifactContent';
import SubmissionArtifactIcon from './SubmissionArtifactIcon';
import MissionSubmissionDownloadDialog from './MissionSubmissionDownloadDialog';
import MissionReportPrint from './MissionReportPrint';

const menuLabels = {
  quality: '품질 및 보안성 판단',
  execution: '분석 수행 내역',
  dashboard: '분석 대시보드',
  report: '최종 분석 보고서',
};

export default function MissionSubmissionResult({ mission, submission }) {
  const [section, setSection] = useState('quality');
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [printSections, setPrintSections] = useState(null);
  const closePrint = useCallback(() => setPrintSections(null), [setPrintSections]);
  const printError = useCallback(
    error => {
      setPrintSections(null);
      toast.error(error?.message || 'PDF 출력 화면을 열지 못했습니다. 다시 시도해 주세요.');
    },
    [setPrintSections]
  );
  if (!submission) return <MissionSubmissionEmptyState />;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border py-3">
        <p className="text-xs text-muted">
          <time dateTime={submission.submittedAt}>
            {formatSubmissionDate(submission.submittedAt)}
          </time>{' '}
          제출
        </p>
        <button
          type="button"
          onClick={() => setDownloadOpen(true)}
          className={`${primaryButtonClass} gap-2`}
        >
          <Download size={14} aria-hidden="true" />
          다운로드
        </button>
      </header>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col md:flex-row">
        <aside
          aria-label="제출 결과물 메뉴"
          className="shrink-0 border-b border-border py-4 md:w-52 md:border-r md:border-b-0 md:pr-3"
        >
          <h3 className="mb-3 px-3 text-xs font-normal text-muted">제출 결과물</h3>
          <nav className="flex gap-2 overflow-x-auto md:flex-col md:gap-1">
            {submissionArtifactSections.map(item => (
              <button
                key={item.id}
                type="button"
                aria-pressed={section === item.id}
                onClick={() => setSection(item.id)}
                className={`flex min-h-12 min-w-40 shrink-0 cursor-pointer items-center gap-3 rounded-lg px-3 py-3 text-left text-sm focus-visible:outline-2 focus-visible:outline-primary md:min-w-0 ${section === item.id ? 'bg-soft-blue font-semibold text-primary' : 'font-normal text-muted hover:bg-background hover:text-text'}`}
              >
                <SubmissionArtifactIcon section={item.id} size={16} className="shrink-0" />
                <span>{menuLabels[item.id]}</span>
              </button>
            ))}
          </nav>
        </aside>
        <div
          key={`${submission.id}:${section}`}
          tabIndex={0}
          aria-label="제출 결과물 내용"
          className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain py-5 md:pl-5"
        >
          <SubmissionArtifactContent section={section} submission={submission} mission={mission} />
        </div>
      </div>
      {downloadOpen && (
        <MissionSubmissionDownloadDialog
          onClose={() => setDownloadOpen(false)}
          onDownload={sections => {
            setDownloadOpen(false);
            setPrintSections(sections);
          }}
        />
      )}
      {printSections && (
        <MissionReportPrint
          key={`${submission.id}:${printSections.join(':')}`}
          submission={submission}
          mission={mission}
          sections={printSections}
          onClose={closePrint}
          onError={printError}
        />
      )}
    </div>
  );
}
