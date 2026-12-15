import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { API_URL } from '@/lib/api/config';
import { getAccessToken, getSessionState, subscribeSession } from '@/lib/auth/session-store';
import { queryClient } from '@/lib/query-client';

/**
 * Live booking updates over the backend's WebSocket (/ws/v1/events). Messages are hints: on each
 * one the matching React Query data is refetched, so REST stays the source of truth. While the
 * socket is down, booking hooks fall back to polling (see useRealtimeConnected).
 */
type ServerMessage = { type: 'READY' | 'STATUS_CHANGED' | 'PAYMENT_UPDATED' | 'CHAT_MESSAGE' | 'OFFERED' | 'OFFERS_CLOSED'; bookingId?: string };

const WS_URL = `${API_URL.replace(/^http/, 'ws')}/ws/v1/events`;
const MAX_BACKOFF_MS = 30_000;

let socket: WebSocket | null = null;
let connected = false;
let backoff = 1_000;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let started = false;
const listeners = new Set<() => void>();

function setConnected(value: boolean) {
  if (connected === value) return;
  connected = value;
  listeners.forEach((l) => l());
}

function onMessage(message: ServerMessage) {
  switch (message.type) {
    case 'READY':
      backoff = 1_000;
      setConnected(true);
      // Catch up on anything that changed while disconnected.
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['worker'] });
      break;
    case 'CHAT_MESSAGE':
      if (message.bookingId) queryClient.invalidateQueries({ queryKey: ['bookings', 'chat', message.bookingId] });
      break;
    case 'STATUS_CHANGED':
    case 'PAYMENT_UPDATED':
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['worker'] });
      break;
    case 'OFFERED':
    case 'OFFERS_CLOSED':
      queryClient.invalidateQueries({ queryKey: ['worker', 'offers'] });
      break;
  }
}

async function connect() {
  if (socket || getSessionState().status !== 'signedIn') return;
  const token = await getAccessToken();
  if (!token || socket) return;
  const ws = new WebSocket(WS_URL);
  socket = ws;
  ws.onopen = () => ws.send(JSON.stringify({ type: 'auth', token }));
  ws.onmessage = (e) => {
    try {
      onMessage(JSON.parse(String(e.data)) as ServerMessage);
    } catch {
      // ignore malformed messages
    }
  };
  ws.onclose = () => {
    if (socket === ws) socket = null;
    setConnected(false);
    scheduleReconnect();
  };
  ws.onerror = () => ws.close();
}

function scheduleReconnect() {
  if (retryTimer || getSessionState().status !== 'signedIn' || AppState.currentState !== 'active') return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void connect();
  }, backoff);
  backoff = Math.min(backoff * 2, MAX_BACKOFF_MS);
}

function disconnect() {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  const ws = socket;
  socket = null;
  ws?.close();
  setConnected(false);
}

/** Connects while signed in and the app is in the foreground. Call once at startup. */
export function startRealtime() {
  if (started) return;
  started = true;
  const sync = () => {
    if (getSessionState().status === 'signedIn' && AppState.currentState === 'active') {
      backoff = 1_000;
      void connect();
    } else {
      disconnect();
    }
  };
  subscribeSession(sync);
  AppState.addEventListener('change', sync);
  sync();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useRealtimeConnected(): boolean {
  return useSyncExternalStore(subscribe, () => connected);
}
