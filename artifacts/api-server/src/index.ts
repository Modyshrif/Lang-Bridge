import app from "./app";
import {
  startDiscordBot,
  stopDiscordBot,
} from "./discord-bot/client";
import { logger } from "./lib/logger";
import { startKeepAlive, stopKeepAlive } from "./lib/keep-alive";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const server = app.listen(port, "0.0.0.0", (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});
const keepAliveTimer = startKeepAlive(port);

void startDiscordBot().catch((err: unknown) => {
  logger.error({ err }, "Discord bot failed to start");
  process.exit(1);
});

const shutdown = async (signal: string) => {
  logger.info({ signal }, "Shutting down Discord bot");
  stopKeepAlive(keepAliveTimer);
  await stopDiscordBot();
  server.close();
  process.exit(0);
};

process.once("SIGINT", () => {
  void shutdown("SIGINT");
});
process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});
