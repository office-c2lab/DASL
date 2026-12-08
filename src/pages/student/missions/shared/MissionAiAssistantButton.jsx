// Matches sift's detail-header-ai-toggle, using the DASL palette.
import { useContext } from 'react';
import { Sparkles } from 'lucide-react';
import { MissionAiAssistantContext } from '../../../../components/assistant/missionAiAssistantContext';
import './MissionAiAssistantButton.css';

export default function MissionAiAssistantButton() {
  const assistant = useContext(MissionAiAssistantContext);
  if (assistant?.open) return null;
  return (
    <button
      id={assistant?.triggerId}
      type="button"
      onClick={assistant?.toggle}
      aria-controls={assistant?.panelId}
      aria-expanded={false}
      aria-haspopup="dialog"
      aria-label="AI 어시스턴트 열기"
      className="mission-ai-toggle shrink-0 self-start"
    >
      <span className="mission-ai-toggle-icon">
        <Sparkles aria-hidden="true" />
      </span>
      <span className="mission-ai-toggle-copy">
        <strong>AI 어시스턴트</strong>
      </span>
    </button>
  );
}
