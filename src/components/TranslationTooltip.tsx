import { Bookmark, Check, Loader2, RefreshCw, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { WordTranslation } from "../types/article";

export interface TooltipPosition {
  x: number;
  top: number;
  bottom: number;
}

interface TranslationTooltipProps {
  word: string;
  position: TooltipPosition;
  loading: boolean;
  error: string | null;
  translation: WordTranslation | null;
  isSaved: boolean;
  onSave: () => void;
  onRetry: () => void;
  onClose: () => void;
}

export function TranslationTooltip({
  word,
  position,
  loading,
  error,
  translation,
  isSaved,
  onSave,
  onRetry,
  onClose,
}: TranslationTooltipProps) {
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    placement: "top" | "bottom";
  }>({
    left: position.x,
    top: position.top - 12,
    placement: "top",
  });

  useLayoutEffect(() => {
    const el = tooltipRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const padding = 16;
    const viewportWidth = window.innerWidth;

    let left = position.x - rect.width / 2;
    if (left < padding) left = padding;
    if (left + rect.width > viewportWidth - padding) {
      left = viewportWidth - rect.width - padding;
    }

    const gap = 12;
    const fitsAbove = position.top - rect.height - gap >= 64;
    const placement: "top" | "bottom" = fitsAbove ? "top" : "bottom";
    const top = fitsAbove
      ? position.top - rect.height - gap
      : position.bottom + gap;

    setCoords({ left, top, placement });
  }, [position, loading, error, translation]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      ref={tooltipRef}
      role="dialog"
      aria-label={`${word} çevirisi`}
      onMouseDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      style={{
        left: `${coords.left}px`,
        top: `${coords.top}px`,
      }}
      className="fixed z-50 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-flow-pink/80 bg-gradient-to-br from-[#FFEBF1] via-flow-bg to-[#F3E8FF] p-4 text-flow-text-dark shadow-xl transition-opacity duration-150"
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="block truncate text-xs font-medium text-flow-text-light">
            {word}
            {translation?.partOfSpeech ? ` · ${translation.partOfSpeech}` : ""}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Çeviri balonunu kapat"
          className="rounded-md p-1 text-flow-text-light transition-colors hover:bg-flow-pink/30 hover:text-flow-text-dark focus-visible:outline-2 focus-visible:outline-flow-text-dark cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-2.5 py-2 text-sm text-flow-text-dark">
          <Loader2
            className="h-4 w-4 animate-spin text-flow-text-dark shrink-0"
            aria-hidden="true"
          />
          <span>Bağlamsal anlam hazırlanıyor...</span>
        </div>
      )}

      {!loading && error && (
        <div className="space-y-3 py-1">
          <p className="text-xs leading-relaxed text-flow-text-dark">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-md bg-flow-text-dark px-3 py-1.5 text-xs font-medium text-flow-bg transition-colors hover:bg-flow-text-dark/90 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>Tekrar Dene</span>
          </button>
        </div>
      )}

      {!loading && !error && translation && (
        <div className="space-y-2.5">
          <div className="text-lg font-bold leading-snug text-flow-text-dark">
            {translation.translation}
          </div>

          <p className="text-xs leading-relaxed text-flow-text-dark/90">
            {translation.contextualMeaning}
          </p>

          {translation.exampleNote && (
            <p className="rounded-md bg-flow-blue/30 px-2.5 py-1.5 text-xs leading-relaxed text-flow-text-dark">
              {translation.exampleNote}
            </p>
          )}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={onSave}
              disabled={isSaved}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isSaved
                  ? "bg-flow-green text-flow-text-dark cursor-default"
                  : "bg-flow-lilac/80 text-flow-text-dark hover:bg-flow-lilac"
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Deftere Kaydedildi</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Deftere Kaydet</span>
                </>
              )}
            </button>

            <span className="text-[11px] text-flow-text-light">
              {coords.placement === "top" ? "Kapatmak için dışarı tıklayın" : "ESC ile kapat"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
