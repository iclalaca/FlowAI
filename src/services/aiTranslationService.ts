import { WordTranslation } from "../types/article";

export interface TranslateWordParams {
  word: string;
  sentence?: string;
  articleTitle?: string;
  signal?: AbortSignal;
}

/**
 * Translates and explains an English word in an AI/tech reading context
 * by calling the backend /api/translate endpoint powered by Google Gemini.
 */
export async function translateWordInContext({
  word,
  sentence,
  articleTitle,
  signal,
}: TranslateWordParams): Promise<WordTranslation> {
  const response = await fetch("/api/translate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      word,
      sentence,
      articleTitle,
    }),
    signal,
  });

  let data: Partial<WordTranslation> & { error?: string } = {};
  try {
    data = (await response.json()) as Partial<WordTranslation> & { error?: string };
  } catch {
    throw new Error("Sunucudan geçerli bir çeviri yanıtı alınamadı.");
  }

  if (!response.ok) {
    throw new Error(
      data.error || "Kelime çevrilirken beklenmeyen bir hata oluştu."
    );
  }

  if (!data.translation || !data.contextualMeaning) {
    throw new Error("Çeviri verisi eksik döndü. Lütfen tekrar deneyin.");
  }

  return {
    word: data.word || word,
    translation: data.translation,
    partOfSpeech: data.partOfSpeech || "Teknik Terim",
    contextualMeaning: data.contextualMeaning,
    exampleNote: data.exampleNote || "",
  };
}
