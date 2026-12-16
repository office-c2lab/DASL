import { createContext, useContext, useEffect, useRef } from 'react';

export const MissionToolsContext = createContext(null);

export function useMissionToolTrigger({
  onClick,
  disabled = false,
  disabledReason,
  expanded = false,
}) {
  const tools = useContext(MissionToolsContext);
  const callback = useRef(onClick);
  useEffect(() => {
    callback.current = onClick;
  });
  const register = tools?.register;
  useEffect(() => {
    if (!register) return;
    return register({ disabled, disabledReason, expanded, onClick: () => callback.current?.() });
  }, [register, disabled, disabledReason, expanded]);
}
