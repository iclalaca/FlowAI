import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Article } from "../types/article";

interface ArticleCardProps {
  article: Article;
  isRead: boolean;
}

export function ArticleCard({ article, isRead }: ArticleCardProps) {
  const toneClasses =
    article.accentTone === "lilac"
      ? "border-flow-lilac/80 bg-flow-lilac/15 hover:bg-flow-lilac/25 hover:border-flow-lilac"
      : "border-flow-blue/90 bg-flow-blue/15 hover:bg-flow-blue/25 hover:border-flow-blue";

  return (
    <Link
      to={`/read/${article.id}`}
      className={`group flex h-full flex-col justify-between rounded-xl border p-6 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow-text-dark ${toneClasses}`}
    >
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-flow-text-light">
          <div className="flex flex-wrap items-center gap-1.5">
            <span>{article.source}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{article.readingTime}</span>
            <span aria-hidden="true">·</span>
            <span>{article.category}</span>
          </div>

          {isRead && (
            <span className="inline-flex items-center gap-1 text-flow-text-dark">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Okundu</span>
            </span>
          )}
        </div>

        <h2 className="mb-2.5 text-xl font-semibold leading-snug tracking-tight text-flow-text-dark">
          {article.title}
        </h2>

        <p className="text-sm leading-relaxed text-flow-text-light">
          {article.summary}
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-flow-text-dark/10 pt-4 text-xs font-semibold text-flow-text-dark">
        <span>Odak Modunda Oku</span>
        <ArrowRight
          className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}
