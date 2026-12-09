import { useId, useState } from 'react';
import { MissionAiAssistantContext } from '../components/assistant/missionAiAssistantContext';
import MissionAiAssistantPanel from './MissionAiAssistantPanel';

export default function MissionAssistantWorkspace({ context, children, assistantEnabled = true }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const triggerId = `${panelId}-trigger`;
  return (
    <MissionAiAssistantContext.Provider
      value={{ open, panelId, triggerId, toggle: () => setOpen(value => !value) }}
    >
      <div className="flex min-h-0 min-w-0 flex-1 gap-4">
        {children}
        {open && assistantEnabled && (
          <MissionAiAssistantPanel
            id={panelId}
            triggerId={triggerId}
            context={context}
            onClose={() => setOpen(false)}
          />
        )}
      </div>
    </MissionAiAssistantContext.Provider>
  );
}
