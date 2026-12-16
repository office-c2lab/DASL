import { useContext } from 'react';
import { createPortal } from 'react-dom';
import {
  MissionToolsContext,
  useMissionToolTrigger,
} from '../components/assistant/missionToolsContext';

export default function MissionToolContent({ children }) {
  const tools = useContext(MissionToolsContext);
  useMissionToolTrigger({ expanded: true });
  if (!tools) return children;
  return tools.slot ? createPortal(children, tools.slot) : null;
}
