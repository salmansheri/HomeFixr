import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";
import { ACCESS_COOKIE } from "@/lib/session-cookies";

const WS_URL = `${API_URL.replace(/^http/, "ws")}/ws/v1/events`;
const HEARTBEAT_MS = 20_000;
/** Ends the stream so EventSource reconnects through proxy.ts, which refreshes the token and rechecks the role. */
const MAX_AGE_MS = 10 * 60_000;

/**
 * Live booking events for the admin pages as Server-Sent Events. The backend's WebSocket needs the
 * access token in its first message, and admin tokens are httpOnly cookies the browser can't read,
 * so this server holds the socket and relays each message. Events are hints: pages refetch on them.
 */
export async function GET(request: Request) {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return new Response("Unauthorized", { status: 401 });

  const encoder = new TextEncoder();
  let shutdown = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const socket = new WebSocket(WS_URL);
      let closed = false;
      const write = (chunk: string) => {
        if (!closed) controller.enqueue(encoder.encode(chunk));
      };
      const heartbeat = setInterval(() => write(": ping\n\n"), HEARTBEAT_MS);
      const expiry = setTimeout(() => shutdown(), MAX_AGE_MS);

      shutdown = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        clearTimeout(expiry);
        socket.close();
        controller.close();
      };

      write("retry: 3000\n\n");
      socket.onopen = () => socket.send(JSON.stringify({ type: "auth", token }));
      socket.onmessage = (e) => {
        const data = String(e.data);
        // READY means the backend accepted the token; pages refetch then to catch up on anything missed.
        write(data.includes('"READY"') ? `event: ready\ndata: {}\n\n` : `data: ${data}\n\n`);
      };
      socket.onclose = () => shutdown();
      socket.onerror = () => shutdown();
      request.signal.addEventListener("abort", () => shutdown());
    },
    cancel() {
      shutdown();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
