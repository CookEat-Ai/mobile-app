/**
 * Server availability for the top banner (2026-12-20). The banner used to show « server unavailable
 * (maintenance) » as soon as the health WebSocket closed once, although proxies and mobile networks close
 * idle sockets and the app kept working. Now:
 * - a closed socket is reopened at once, then after 2, 5, 10 and 15 s;
 * - the server counts as down only after 3 failed attempts in a row;
 * - any HTTP answer from the server (even 4xx) proves it is up: no banner for 60 s after one.
 */
export const RECONNECT_DELAYS_MS = [500, 2000, 5000, 10000, 15000];
export const FAILURES_BEFORE_DOWN = 3;
export const RECENT_HTTP_MS = 60_000;
export const WS_OPEN_TIMEOUT_MS = 10_000;

export class ApiHealth {
  private failures = 0;
  private lastHttpAt = 0;
  private down = false;

  constructor(private readonly onChange: (available: boolean) => void, private readonly now: () => number = Date.now) {}

  get available() { return !this.down; }

  /** Delay before the next reconnection attempt, growing with consecutive failures. */
  reconnectDelay() {
    return RECONNECT_DELAYS_MS[Math.min(Math.max(this.failures - 1, 0), RECONNECT_DELAYS_MS.length - 1)];
  }

  socketOpened() {
    this.failures = 0;
    this.set(false);
  }

  socketFailed() {
    this.failures++;
    const recentHttp = this.now() - this.lastHttpAt < RECENT_HTTP_MS;
    if (this.failures >= FAILURES_BEFORE_DOWN && !recentHttp) this.set(true);
  }

  /** The server answered an HTTP request: a status below 500 means it is reachable. */
  httpAnswered(status: number) {
    if (status >= 500) return;
    this.lastHttpAt = this.now();
    this.set(false);
  }

  /** The app went to the background: the socket is closed on purpose, which is no failure. */
  paused() {
    this.failures = 0;
  }

  private set(down: boolean) {
    if (down === this.down) return;
    this.down = down;
    this.onChange(!down);
  }
}
