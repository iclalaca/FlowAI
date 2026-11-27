export type ArticleCategory = "Mimari" | "Ajanlar" | "Modeller" | "Sistemler";

export interface Article {
  id: string;
  title: string;
  summary: string;
  source: string;
  readingTime: string;
  category: ArticleCategory;
  publishedDate: string;
  accentTone: "lilac" | "blue";
  paragraphs: string[];
  isCustom?: boolean;
}

export interface WordTranslation {
  word: string;
  translation: string;
  partOfSpeech: string;
  contextualMeaning: string;
  exampleNote: string;
}

export interface SavedVocabularyItem extends WordTranslation {
  id: string;
  articleId: string;
  articleTitle: string;
  sentence: string;
  savedAt: string;
}
