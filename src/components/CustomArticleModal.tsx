import { Loader2, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useReading } from "../context/ReadingContext";
import { ArticleCategory } from "../types/article";

const CATEGORIES: ArticleCategory[] = [
  "Modeller",
  "Ajanlar",
  "Mimari",
  "Sistemler",
];

export function CustomArticleModal() {
  const { isCustomModalOpen, setCustomModalOpen, addCustomArticle } =
    useReading();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [source, setSource] = useState("");
  const [category, setCategory] = useState<ArticleCategory>("Modeller");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isCustomModalOpen) return null;

  const handleClose = () => {
    if (submitting) return;
    setError(null);
    setCustomModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Lütfen makale için bir başlık girin.");
      return;
    }
    if (content.trim().split(/\s+/).length < 5) {
      setError("Lütfen en az birkaç kelimelik İngilizce metin yapıştırın.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const created = await addCustomArticle({
        title,
        source,
        category,
        content,
      });

      setTitle("");
      setSource("");
      setContent("");
      setCustomModalOpen(false);
      navigate(`/read/${created.id}`);
    } catch {
      setError("Makale kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-article-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-flow-text-dark/35 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-flow-lilac bg-flow-bg p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2
              id="custom-article-title"
              className="text-xl font-bold tracking-tight text-flow-text-dark"
            >
              Kendi İngilizce Metnini Ekle
            </h2>
            <p className="mt-1 text-sm text-flow-text-light">
              Takip ettiğiniz bir AI makalesini veya bülteni yapıştırın, odak modunda çift tıklayarak okuyun.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Modalı kapat"
            className="rounded-lg p-1.5 text-flow-text-light transition-colors hover:bg-flow-lilac/40 hover:text-flow-text-dark cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="article-title"
              className="mb-1.5 block text-xs font-semibold text-flow-text-dark"
            >
              Makale Başlığı
            </label>
            <input
              id="article-title"
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Örn: Efficient KV Cache Compression in Long Contexts"
              className="w-full rounded-lg border border-flow-lilac/80 bg-white px-3.5 py-2.5 text-sm text-flow-text-dark placeholder:text-flow-text-light/60 focus:border-flow-text-dark focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="article-source"
                className="mb-1.5 block text-xs font-semibold text-flow-text-dark"
              >
                Kaynak (İsteğe Bağlı)
              </label>
              <input
                id="article-source"
                type="text"
                maxLength={100}
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Örn: arXiv, Tech Blog"
                className="w-full rounded-lg border border-flow-lilac/80 bg-white px-3.5 py-2.5 text-sm text-flow-text-dark placeholder:text-flow-text-light/60 focus:border-flow-text-dark focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="article-category"
                className="mb-1.5 block text-xs font-semibold text-flow-text-dark"
              >
                Kategori
              </label>
              <select
                id="article-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ArticleCategory)}
                className="w-full rounded-lg border border-flow-lilac/80 bg-white px-3.5 py-2.5 text-sm text-flow-text-dark focus:border-flow-text-dark focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="article-content"
              className="mb-1.5 block text-xs font-semibold text-flow-text-dark"
            >
              İngilizce Makale Metni
            </label>
            <textarea
              id="article-content"
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="İngilizce paragrafları buraya yapıştırın..."
              className="w-full rounded-lg border border-flow-lilac/80 bg-white px-3.5 py-2.5 font-serif text-sm leading-relaxed text-flow-text-dark placeholder:font-sans placeholder:text-flow-text-light/60 focus:border-flow-text-dark focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-flow-pink/35 px-3 py-2 text-xs font-medium text-flow-text-dark">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-flow-text-light transition-colors hover:text-flow-text-dark cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-flow-text-dark px-5 py-2 text-xs font-semibold text-flow-bg transition-colors hover:bg-flow-text-dark/90 disabled:opacity-60 cursor-pointer"
            >
              {submitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{submitting ? "Kaydediliyor..." : "Ekle ve Okumaya Başla"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
