import { onlineManager } from '@tanstack/react-query';
import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from 'expo-network';
import { useSyncExternalStore } from 'react';

/**
 * Tells React Query when the phone goes offline, so queries pause instead of failing and refetch
 * when the connection returns. `isInternetReachable` is unknown on some platforms; unknown counts as online.
 */
function isOnline(state: NetworkState) {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

let online = true;
let started = false;
const listeners = new Set<() => void>();

function set(value: boolean) {
  if (online === value) return;
  online = value;
  listeners.forEach((l) => l());
}

export function startNetworkWatch() {
  if (started) return;
  started = true;
  onlineManager.setEventListener((setOnline) => {
    const apply = (state: NetworkState) => {
      set(isOnline(state));
      setOnline(isOnline(state));
    };
    const sub = addNetworkStateListener(apply);
    getNetworkStateAsync().then(apply).catch(() => undefined);
    return () => sub.remove();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(subscribe, () => online);
}
