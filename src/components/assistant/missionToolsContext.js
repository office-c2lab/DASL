import { createContext, useContext, useEffect, useRef } from 'react';

export const MissionToolsContext = createContext(null);

export function useMissionToolTrigger({
  onClick,
  disabled = false,
  disabledReason,
  expanded = false,
  tool = 'stage',
}) {
  const tools = useContext(MissionToolsContext);
  const callback = useRef(onClick);
  useEffect(() => {
    callback.current = onClick;
  });
  const register = tools?.register;
  useEffect(() => {
    if (!register) return;
    return register(tool, {
      disabled,
      disabledReason,
      expanded,
      onClick: () => callback.current?.(),
    });
  }, [register, tool, disabled, disabledReason, expanded]);
}
