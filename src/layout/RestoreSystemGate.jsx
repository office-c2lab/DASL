import { useEffect, useState, useSyncExternalStore } from 'react';
import { router } from '../routes/router';
import { useAuthStore } from '../stores/useAuthStore';
import { useBackupsStore } from '../stores/useBackupsStore';
import { isRestoreMaintenance, useRestoreSystemStore } from '../stores/useRestoreSystemStore';
import MaintenancePage from '../pages/maintenance/MaintenancePage';
import RestoreProgressDialog from '../pages/admin/system/backup/RestoreProgressDialog';
import RestoreResultDialog from '../pages/admin/system/backup/RestoreResultDialog';

const acknowledgementKey = 'dasl.restoreAcknowledged';
function readAcknowledgement() {
  try {
    return sessionStorage.getItem(acknowledgementKey);
  } catch {
    return null;
  }
}

export default function RestoreSystemGate({ children }) {
  const { operation, lastSuccessId, refresh } = useRestoreSystemStore();
  const auth = useAuthStore();
  const { expireForRestore, acknowledgeRestore } = auth;
  const pathname = useSyncExternalStore(router.subscribe, () => router.state.location.pathname);
  const loginRole = /^\/(admin|professor|student)\/login/u.exec(pathname)?.[1];
  const role = auth.isLoggedIn || auth.expiredByRestoreId ? auth.role : (loginRole ?? auth.role);
  const [acknowledged, setAcknowledged] = useState(readAcknowledgement);
  const needsExpiration =
    auth.isLoggedIn && lastSuccessId && auth.sessionRestoreId !== lastSuccessId;
  const maintenance = isRestoreMaintenance(operation);
  const running = operation && ['running', 'queued'].includes(operation.status);
  const showSuccess =
    operation?.status === 'completed' &&
    (needsExpiration || auth.expiredByRestoreId) &&
    acknowledged !== operation.id;
  const showFailure =
    auth.isLoggedIn &&
    role === 'admin' &&
    operation?.status === 'failed' &&
    acknowledged !== operation.id;
  const blocked = maintenance && (role !== 'admin' || !running);

  useEffect(() => {
    if (needsExpiration) {
      expireForRestore(lastSuccessId);
      if (operation?.status !== 'completed') {
        acknowledgeRestore();
        router.navigate(`/${role}/login`, { replace: true });
      }
    }
  }, [
    needsExpiration,
    lastSuccessId,
    operation?.status,
    role,
    expireForRestore,
    acknowledgeRestore,
  ]);

  useEffect(() => {
    if (!operation?.id || role !== 'admin') return;
    try {
      useBackupsStore.getState().syncRestoreState();
    } catch {
      /* Keep the shared maintenance state when local history is unavailable. */
    }
    if (running && auth.isLoggedIn)
      void useBackupsStore
        .getState()
        .resumeRestore()
        .catch(() => {});
  }, [operation?.id, operation?.status, running, role, auth.isLoggedIn]);

  function confirmResult() {
    try {
      sessionStorage.setItem(acknowledgementKey, operation.id);
    } catch {
      /* Acknowledge in memory. */
    }
    setAcknowledged(operation.id);
    if (operation.status === 'completed') {
      auth.acknowledgeRestore();
      router.navigate(`/${role}/login`, { replace: true });
    }
  }
  return (
    <>
      {blocked ? (
        <MaintenancePage inspectionRequired={operation.status === 'failed'} onRefresh={refresh} />
      ) : needsExpiration || auth.expiredByRestoreId ? (
        <div className="min-h-dvh bg-background" />
      ) : (
        children
      )}
      {running && role === 'admin' && auth.isLoggedIn && (
        <RestoreProgressDialog key={operation.id} job={operation} />
      )}
      {(showSuccess || showFailure) && (
        <RestoreResultDialog key={operation.id} operation={operation} onConfirm={confirmResult} />
      )}
    </>
  );
}
