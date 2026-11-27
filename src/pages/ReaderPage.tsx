import { ArrowLeft, ArrowRight, Check, Info } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  TooltipPosition,
  TranslationTooltip,
} from "../components/TranslationTooltip";
import { useReading } from "../context/ReadingContext";
import { translateWordInContext } from "../services/aiTranslationService";
import { WordTranslation } from "../types/article";

type TextScale = "sm" | "md" | "lg";

const TEXT_SCALE_CLASSES: Record<TextScale, string> = {
  sm: "text-base leading-[1.8]",
  md: "text-[18px] leading-[1.85]",
  lg: "text-xl leading-[1.9]",
};

function extractSurroundingSentence(
  node: Node | null,
  selectedWord: string
): string {
  const fullText = node?.textContent ?? "";
  if (!fullText) return "";
  const sentences = fullText.split(/(?<=[.!?])\s+/);
  const lowerWord = selectedWord.toLowerCase();
  const matching = sentences.find((s) => s.toLowerCase().includes(lowerWord));
  return (matching ?? fullText).slice(0, 400).trim();
}

export function ReaderPage() {
  const { id } = useParams<{ id: string }>();
  const {
    articles,
    getArticleById,
    readArticleIds,
    markArticleAsRead,
    saveVocabularyWord,
    isWordSaved,
  } = useReading();

  const article = id ? getArticleById(id) : undefined;

  const [textScale, setTextScale] = useState<TextScale>("md");
  const [scrollProgress, setScrollProgress] = useState(0);

  const [activeWord, setActiveWord] = useState<string | null>(null);
  const [activeSentence, setActiveSentence] = useState<string>("");
  const [tooltipPos, setTooltipPos] = useState<TooltipPosition | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [translation, setTranslation] = useState<WordTranslation | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setActiveWord(null);
    setTooltipPos(null);
    setTranslation(null);
    setError(null);
  }, [id]);

  useEffect(() => {
    const handleScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(100);
        return;
      }
      const pct = Math.min(
        100,
        Math.max(0, Math.round((window.scrollY / docHeight) * 100))
      );
      setScrollProgress(pct);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [id]);

  const closeTooltip = useCallback(() => {
    abortControllerRef.current?.abort();
    setActiveWord(null);
    setTooltipPos(null);
    setTranslation(null);
    setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!activeWord) return;

    const handleOutsideClick = () => {
      closeTooltip();
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [activeWord, closeTooltip]);

  const requestTranslation = useCallback(
    async (word: string, sentence: string) => {
      if (!article) return;

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setLoading(true);
      setError(null);
      setTranslation(null);

      try {
        const result = await translateWordInContext({
          word,
          sentence,
          articleTitle: article.title,
          signal: controller.signal,
        });
        setTranslation(result);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Kelime çevrilirken bir sorun oluştu."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [article]
  );

  const handleDoubleClick = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const rawText = selection.toString().trim();
    const cleanedWord = rawText.replace(
      /^[^\p{L}\p{N}-]+|[^\p{L}\p{N}-]+$/gu,
      ""
    );

    if (!cleanedWord || cleanedWord.length > 48 || /\s{2,}/.test(cleanedWord)) {
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const sentence = extractSurroundingSentence(
      selection.anchorNode,
      cleanedWord
    );

    setActiveWord(cleanedWord);
    setActiveSentence(sentence);
    setTooltipPos({
      x: rect.left + rect.width / 2,
      top: rect.top,
      bottom: rect.bottom,
    });

    void requestTranslation(cleanedWord, sentence);
  };

  if (!article) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="mb-3 text-2xl font-bold text-flow-text-dark">
          Makale bulunamadı
        </h1>
        <p className="mb-6 text-sm text-flow-text-light">
          Aradığınız makale silinmiş veya bağlantısı değişmiş olabilir.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-flow-text-dark px-5 py-2.5 text-sm font-semibold text-flow-bg"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Makalelere Dön</span>
        </Link>
      </div>
    );
  }

  const isRead = readArticleIds.includes(article.id);
  const currentIndex = articles.findIndex((a) => a.id === article.id);
  const nextArticle =
    currentIndex >= 0 && currentIndex + 1 < articles.length
      ? articles[currentIndex + 1]
      : articles[0];

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 z-50 h-0.5 bg-flow-pink transition-[width] duration-150"
        style={{ width: `${scrollProgress}%` }}
      />

      <div className="mx-auto max-w-2xl px-6 py-10 md:py-14">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-flow-text-light transition-colors hover:text-flow-text-dark"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Makalelere Dön</span>
          </Link>

          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Metin boyutu"
              className="flex items-center gap-1 rounded-lg bg-flow-lilac/25 p-1"
            >
              {(
                [
                  { id: "sm", label: "A-" },
                  { id: "md", label: "A" },
                  { id: "lg", label: "A+" },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setTextScale(option.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    textScale === option.id
                      ? "bg-white text-flow-text-dark shadow-xs"
                      : "text-flow-text-light hover:text-flow-text-dark"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => markArticleAsRead(article.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isRead
                  ? "bg-flow-green text-flow-text-dark"
                  : "border border-flow-lilac bg-white text-flow-text-dark hover:bg-flow-lilac/25"
              }`}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRead ? "Okundu" : "Okundu İşaretle"}</span>
            </button>
          </div>
        </div>

        <header className="mb-8 border-b border-flow-lilac/50 pb-7">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-flow-text-light">
            <span>{article.source}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{article.readingTime}</span>
            <span aria-hidden="true">·</span>
            <span>{article.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{article.publishedDate}</span>
          </div>

          <h1 className="mb-4 text-balance text-3xl font-bold leading-tight tracking-tight text-flow-text-dark sm:text-[2.15rem]">
            {article.title}
          </h1>

          <p className="text-base leading-relaxed text-flow-text-light">
            {article.summary}
          </p>
        </header>

        <div className="mb-8 flex items-start gap-3 rounded-xl bg-flow-blue/25 px-4 py-3 text-xs leading-relaxed text-flow-text-dark">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-flow-text-dark"
            aria-hidden="true"
          />
          <span>
            Okurken bilmediğiniz herhangi bir İngilizce kelimeye{" "}
            <strong>çift tıklayın</strong>; bağlama uygun Türkçe çeviri ve AI
            açıklaması kelimenin üzerinde açılır.
          </span>
        </div>

        <article
          onDoubleClick={handleDoubleClick}
          className={`space-y-6 font-serif text-flow-text-dark select-text ${TEXT_SCALE_CLASSES[textScale]}`}
        >
          {article.paragraphs.map((paragraph, index) => (
            <p key={index} className="leading-[1.85]">
              {paragraph}
            </p>
          ))}
        </article>

        <div className="mt-14 flex flex-col justify-between gap-4 border-t border-flow-lilac/50 pt-8 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => markArticleAsRead(article.id)}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              isRead
                ? "bg-flow-green text-flow-text-dark"
                : "bg-flow-lilac/60 text-flow-text-dark hover:bg-flow-lilac"
            }`}
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>
              {isRead ? "Bu makaleyi tamamladınız" : "Okumayı Tamamla"}
            </span>
          </button>

          {nextArticle && nextArticle.id !== article.id && (
            <Link
              to={`/read/${nextArticle.id}`}
              className="inline-flex items-center gap-2 text-xs font-semibold text-flow-text-dark underline decoration-flow-blue decoration-2 underline-offset-4 hover:decoration-flow-pink"
            >
              <span className="max-w-[260px] truncate">
                Sonraki: {nextArticle.title}
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {activeWord && tooltipPos && (
        <TranslationTooltip
          word={activeWord}
          position={tooltipPos}
          loading={loading}
          error={error}
          translation={translation}
          isSaved={
            translation ? isWordSaved(translation.word, article.id) : false
          }
          onSave={() => {
            if (translation) {
              saveVocabularyWord(translation, {
                articleId: article.id,
                articleTitle: article.title,
                sentence: activeSentence,
              });
            }
          }}
          onRetry={() => {
            void requestTranslation(activeWord, activeSentence);
          }}
          onClose={closeTooltip}
        />
      )}
    </>
  );
}
