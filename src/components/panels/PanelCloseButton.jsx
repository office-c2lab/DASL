import { useContext } from 'react';
import { X } from 'lucide-react';
import { MissionToolsContext } from '../assistant/missionToolsContext';

export default function PanelCloseButton({
  onClose,
  ariaLabel = '도구 패널 닫기',
  className = '',
}) {
  const tools = useContext(MissionToolsContext);
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClose ?? (() => tools?.setActive(null))}
      className={`flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary ${className}`}
    >
      <X size={20} aria-hidden="true" />
    </button>
  );
}
