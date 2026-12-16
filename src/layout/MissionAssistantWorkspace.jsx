import { useContext, useEffect } from 'react';
import { MissionToolsContext } from '../components/assistant/missionToolsContext';

export default function MissionAssistantWorkspace({ context, children }) {
  const tools = useContext(MissionToolsContext);
  const setContext = tools?.setAssistantContext;
  useEffect(() => {
    setContext?.(context);
  }, [setContext, context]);
  useEffect(() => () => setContext?.(null), [setContext]);
  return children;
}
