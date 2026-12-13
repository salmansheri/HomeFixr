"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

type BookingEvent = { type: "STATUS_CHANGED" | "OFFERED" | "OFFERS_CLOSED"; bookingId: string };

const FALLBACK_POLL_MS = 15_000;
const REOPEN_MS = 5_000;
const DEBOUNCE_MS = 200;

/**
 * Re-renders the page's server data as soon as the backend reports a booking change, through the
 * admin server's /events stream. With `bookingId` it reacts only to that booking (offers included);
 * without it, to any status change. Polls while the stream is down and pauses in background tabs.
 */
export function LiveRefresh({ bookingId }: { bookingId?: string }) {
  const router = useRouter();

  useEffect(() => {
    let source: EventSource | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;
    let reopen: ReturnType<typeof setTimeout> | undefined;
    let debounce: ReturnType<typeof setTimeout> | undefined;

    const refresh = () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => router.refresh(), DEBOUNCE_MS);
    };
    const startPolling = () => {
      if (poll === undefined) poll = setInterval(() => router.refresh(), FALLBACK_POLL_MS);
    };
    const stopPolling = () => {
      clearInterval(poll);
      poll = undefined;
    };

    const open = () => {
      if (source) return;
      const es = new EventSource("/events");
      source = es;
      // Connected (or reconnected): catch up on anything that changed while the stream was down.
      es.addEventListener("ready", () => {
        stopPolling();
        refresh();
      });
      es.onmessage = (e: MessageEvent<string>) => {
        const event = JSON.parse(e.data) as BookingEvent;
        if (bookingId ? event.bookingId === bookingId : event.type === "STATUS_CHANGED") refresh();
      };
      es.onerror = () => {
        startPolling();
        // EventSource retries by itself unless the server refused the stream (signed out, wrong type).
        if (es.readyState === EventSource.CLOSED) {
          source = undefined;
          reopen = setTimeout(open, REOPEN_MS);
        }
      };
    };
    const close = () => {
      source?.close();
      source = undefined;
      clearTimeout(reopen);
      stopPolling();
    };
    const onVisibility = () => (document.visibilityState === "visible" ? open() : close());

    if (document.visibilityState === "visible") open();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      close();
      clearTimeout(debounce);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router, bookingId]);

  return null;
}
