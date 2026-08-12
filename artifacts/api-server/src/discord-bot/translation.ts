import { translate } from "@vitalets/google-translate-api";
import { logger } from "../lib/logger";

const arabicCharacterPattern =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u;
const latinCharacterPattern = /[A-Za-zÄÖÜäöüß]/u;
const germanWordPattern =
  /\b(der|die|das|den|dem|des|ein|eine|einer|einen|und|oder|aber|ich|du|er|sie|es|wir|ihr|Sie|ist|sind|bin|bist|nicht|kein|keine|mit|für|von|auf|auch|wie|geht|hallo|danke|bitte|guten|morgen|abend|heute)\b/iu;

export type TranslationResult =
  | {
      language: "arabic";
      germanTranslation: string;
    }
  | {
      language: "german";
      correctedGerman: string;
      arabicTranslation: string;
    }
  | {
      language: "other";
    };

function countMatches(text: string, pattern: RegExp): number {
  return Array.from(text).filter((character) => pattern.test(character)).length;
}

function isPrimarilyArabic(content: string): boolean {
  const arabicCharacters = countMatches(content, arabicCharacterPattern);
  const latinCharacters = countMatches(content, latinCharacterPattern);
  return arabicCharacters > 0 && arabicCharacters >= latinCharacters;
}

function isLikelyGerman(content: string): boolean {
  return !arabicCharacterPattern.test(content) && germanWordPattern.test(content);
}

function capitalizeSentenceStarts(content: string): string {
  return content.replace(
    /(^\s*[a-zäöüß]|(?<=[.!?]\s+)[a-zäöüß])/gu,
    (character) => character.toUpperCase(),
  );
}

function applyCommonGermanCorrections(content: string): string {
  let corrected = content
    .replace(/\s+/gu, " ")
    .replace(/\s+([,.!?;:])/gu, "$1")
    .replace(/([,.!?;:])(?=[^\s])/gu, "$1 ")
    .trim();

  const corrections: Array<[RegExp, string]> = [
    [/\bich habe gegangen\b/giu, "ich bin gegangen"],
    [/\bdu hast gegangen\b/giu, "du bist gegangen"],
    [/\b(er|sie) hat gegangen\b/giu, "$1 ist gegangen"],
    [/\bwir haben gegangen\b/giu, "wir sind gegangen"],
    [/\bihr habt gegangen\b/giu, "ihr seid gegangen"],
    [/\bSie haben gegangen\b/gu, "Sie sind gegangen"],
    [/\bgarnicht\b/giu, "gar nicht"],
    [/\bauf wiedersehen\b/giu, "Auf Wiedersehen"],
    [/\bdie Haus\b/giu, "das Haus"],
    [/\bdas Frau\b/giu, "die Frau"],
    [/\bder Mädchen\b/giu, "das Mädchen"],
  ];

  for (const [pattern, replacement] of corrections) {
    corrected = corrected.replace(pattern, replacement);
  }

  return capitalizeSentenceStarts(corrected);
}

async function translateWithoutApiKey(
  content: string,
  from: "ar" | "de",
  to: "de" | "ar",
): Promise<string> {
  const result = await translate(content, { from, to });
  const translated = result.text.trim();

  if (!translated) {
    throw new Error("The free translation service returned an empty result.");
  }

  return translated;
}

export async function translateMessage(
  content: string,
): Promise<TranslationResult> {
  if (isPrimarilyArabic(content)) {
    return {
      language: "arabic",
      germanTranslation: await translateWithoutApiKey(content, "ar", "de"),
    };
  }

  if (!isLikelyGerman(content)) {
    return { language: "other" };
  }

  const correctedGerman = applyCommonGermanCorrections(content);

  try {
    return {
      language: "german",
      correctedGerman,
      arabicTranslation: await translateWithoutApiKey(
        correctedGerman,
        "de",
        "ar",
      ),
    };
  } catch (error) {
    logger.error({ err: error }, "Free translation service request failed");
    throw error;
  }
}