import http from "node:http";
import { logger } from "./logger";

const KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1000;
const KEEP_ALIVE_PATH = "/api/healthz";

export function startKeepAlive(port: number): NodeJS.Timeout {
  const ping = () => {
    const request = http.get(
      {
        hostname: "127.0.0.1",
        port,
        path: KEEP_ALIVE_PATH,
        timeout: 10_000,
      },
      (response) => {
        response.resume();

        logger.debug(
          { statusCode: response.statusCode, path: KEEP_ALIVE_PATH },
          "Keep-alive ping completed",
        );
      },
    );

    request.on("timeout", () => {
      request.destroy(new Error("Keep-alive request timed out."));
    });

    request.on("error", (err) => {
      logger.warn({ err, path: KEEP_ALIVE_PATH }, "Keep-alive ping failed");
    });
  };

  const timer = setInterval(ping, KEEP_ALIVE_INTERVAL_MS);
  timer.unref();
  logger.info(
    { intervalMinutes: KEEP_ALIVE_INTERVAL_MS / 60_000, path: KEEP_ALIVE_PATH },
    "Keep-alive loop started",
  );

  return timer;
}

export function stopKeepAlive(timer: NodeJS.Timeout): void {
  clearInterval(timer);
  logger.info("Keep-alive loop stopped");
}