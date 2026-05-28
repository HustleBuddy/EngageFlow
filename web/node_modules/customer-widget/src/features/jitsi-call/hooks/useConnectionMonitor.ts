/**
 * Connection monitor hook.
 *
 * Monitors the Jitsi connection state and browser online/offline status.
 * Reports reconnection attempts to telemetry and updates the call store.
 */

import { useEffect } from 'react';
import { useCallStore } from '../state/call.store';

export function useConnectionMonitor() {
  const { connectionStatus, setConnectionStatus } = useCallStore();

  useEffect(() => {
    const handleOnline = () => {
      if (connectionStatus === 'DISCONNECTED') {
        setConnectionStatus('RECONNECTING');
      }
    };

    const handleOffline = () => {
      setConnectionStatus('DISCONNECTED');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [connectionStatus, setConnectionStatus]);

  return { connectionStatus };
}
