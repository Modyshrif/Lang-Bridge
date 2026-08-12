import {
  Client,
  Events,
  GatewayIntentBits,
  type Message,
} from "discord.js";
import { logger } from "../lib/logger";
import { translateMessage } from "./translation";

const discordBotToken = process.env["DISCORD_BOT_TOKEN"];

if (!discordBotToken) {
  throw new Error(
    "DISCORD_BOT_TOKEN is required to connect the Discord bot.",
  );
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

let messageQueue = Promise.resolve();

function formatReply(
  result: Awaited<ReturnType<typeof translateMessage>>,
): string | null {
  if (result.language === "arabic") {
    return result.germanTranslation;
  }

  if (result.language === "german") {
    return [
      "**Korrigiertes Deutsch:**",
      result.correctedGerman,
      "",
      "**Arabische Übersetzung:**",
      result.arabicTranslation,
    ].join("\n");
  }

  return null;
}

async function handleMessage(message: Message): Promise<void> {
  if (message.author.bot || !message.guild || !message.content.trim()) {
    return;
  }

  try {
    const result = await translateMessage(message.content);
    const reply = formatReply(result);

    if (!reply) {
      return;
    }

    await message.reply({
      content: reply,
      allowedMentions: { repliedUser: false },
    });

    logger.info(
      {
        guildId: message.guild.id,
        channelId: message.channel.id,
        language: result.language,
      },
      "Sent language assistance reply",
    );
  } catch (error) {
    logger.error(
      {
        err: error,
        guildId: message.guild.id,
        channelId: message.channel.id,
      },
      "Failed to process Discord message",
    );
  }
}

export async function startDiscordBot(): Promise<void> {
  client.once(Events.ClientReady, (readyClient) => {
    logger.info(
      { userTag: readyClient.user.tag, userId: readyClient.user.id },
      "Discord bot is ready",
    );
  });

  client.on(Events.MessageCreate, (message) => {
    messageQueue = messageQueue.then(() => handleMessage(message));
  });

  await client.login(discordBotToken);
}

export async function stopDiscordBot(): Promise<void> {
  client.destroy();
}
