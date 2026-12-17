import Tooltip from '../../../../components/tooltip/Tooltip';
import { FolderOpen } from 'lucide-react';

export default function MissionHistoryLoadButton({ ariaLabel, onClick, disabled, title }) {
  return (
    <Tooltip
      as="button"
      type="button"
      aria-label={ariaLabel}
      content={title}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-primary hover:bg-soft-blue focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-disabled"
    >
      <FolderOpen size={15} aria-hidden="true" />
      조건 불러오기
    </Tooltip>
  );
}
