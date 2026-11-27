import { ArrowRight, BookOpen, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArticleCard } from "../components/ArticleCard";
import { useReading } from "../context/ReadingContext";
import { ArticleCategory } from "../types/article";

const FILTER_OPTIONS: Array<"Tümü" | ArticleCategory> = [
  "Tümü",
  "Modeller",
  "Ajanlar",
  "Mimari",
  "Sistemler",
];

export function HomePage() {
  const { articles, readArticleIds, setCustomModalOpen, authError } =
    useReading();
  const [selectedCategory, setSelectedCategory] = useState<
    "Tümü" | ArticleCategory
  >("Tümü");
  const [heroImageError, setHeroImageError] = useState(false);

  const filteredArticles =
    selectedCategory === "Tümü"
      ? articles
      : articles.filter((article) => article.category === selectedCategory);

  const firstUnread =
    articles.find((a) => !readArticleIds.includes(a.id)) ?? articles[0];

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 md:py-14">
      {authError && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-flow-pink bg-flow-pink/25 px-4 py-3 text-xs font-medium text-flow-text-dark"
        >
          {authError}
        </div>
      )}

      <section className="grid grid-cols-1 items-stretch gap-8 pb-14 md:grid-cols-12">
        <div className="flex flex-col justify-center md:col-span-7">
          <p className="mb-3 text-xs font-semibold tracking-wide text-flow-text-light">
            Odaklanmış AI ve Teknoloji Okuyucusu
          </p>
          <h1 className="mb-4 max-w-xl text-balance text-3xl font-bold leading-tight tracking-tight text-flow-text-dark sm:text-4xl lg:text-[2.65rem]">
            İngilizce yapay zekâ güncellemelerini akışı bozmadan okuyun.
          </h1>
          <p className="mb-7 max-w-lg text-base leading-relaxed text-flow-text-light">
            Sözlük sekmeleri arasında kaybolmayın. Dikkat dağıtmayan okuma
            alanında bilmediğiniz kelimeye çift tıklayın; bağlama özel Türkçe
            çevirisini ve teknik anlamını anında görün.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            {firstUnread && (
              <Link
                to={`/read/${firstUnread.id}`}
                className="inline-flex items-center gap-2 rounded-lg bg-flow-text-dark px-5 py-3 text-sm font-semibold text-flow-bg transition-colors hover:bg-flow-text-dark/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow-text-dark whitespace-nowrap shrink-0"
              >
                <span>Okumaya Başla</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <a
              href="#makale-akisi"
              className="text-sm font-semibold text-flow-text-dark underline decoration-flow-lilac decoration-2 underline-offset-4 transition-colors hover:decoration-flow-pink whitespace-nowrap shrink-0"
            >
              Güncel Makaleleri İncele
            </a>
          </div>
        </div>

        <div className="md:col-span-5">
          <div className="h-full min-h-[240px] overflow-hidden rounded-2xl border border-flow-lilac/70 bg-flow-lilac/15">
            {!heroImageError ? (
              <img
                src="/src/assets/images/flowai_editorial_reading_1795800046081.jpg"
                alt="FlowAI için açık kitap sayfalarından oluşan minimalist pastel editoryal illüstrasyon"
                referrerPolicy="no-referrer"
                onError={() => setHeroImageError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center bg-gradient-to-br from-flow-lilac/35 via-flow-bg to-flow-blue/35 p-8 text-center">
                <BookOpen
                  className="mb-3 h-8 w-8 text-flow-text-dark"
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-flow-text-dark">
                  FlowAI Editoryal Okuma Alanı
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="makale-akisi" className="border-t border-flow-lilac/50 pt-12">
        <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-flow-text-dark">
              Güncel AI Makale Akışı
            </h2>
            <p className="mt-1 text-sm text-flow-text-light">
              İngilizce tam metinler, Türkçe özetler ve anlık çift tık çeviri
              desteği.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Makale kategorileri"
              className="flex flex-wrap items-center gap-1 rounded-lg bg-flow-lilac/25 p-1"
            >
              {FILTER_OPTIONS.map((category) => {
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(category)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? "bg-white text-flow-text-dark shadow-xs"
                        : "text-flow-text-light hover:text-flow-text-dark"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setCustomModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-flow-lilac bg-white px-3.5 py-2 text-xs font-semibold text-flow-text-dark transition-colors hover:bg-flow-lilac/25 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Metin Ekle</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredArticles.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              isRead={readArticleIds.includes(article.id)}
            />
          ))}
        </div>
      </section>

      <section
        id="nasil-calisir"
        className="mt-16 border-t border-flow-lilac/50 pt-12"
      >
        <div className="mb-8 max-w-xl">
          <h2 className="text-2xl font-bold tracking-tight text-flow-text-dark">
            Kesintisiz Okuma Akışı Nasıl Çalışır
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-flow-text-light">
            Yabancı kaynaklı yapay zekâ literatürünü kendi okuma hızınızda
            kavramanız için tasarlanmış üç yalın adım.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-flow-lilac/70 bg-white/70 p-6">
            <h3 className="mb-2 text-base font-semibold text-flow-text-dark">
              01. Makaleyi Seçin
            </h3>
            <p className="text-sm leading-relaxed text-flow-text-light">
              Güncel akıştan bir makale seçin veya Metin Ekle düğmesiyle kendi
              İngilizce makalenizi kitaplığınıza ekleyin.
            </p>
          </div>

          <div className="rounded-xl border border-flow-blue/80 bg-white/70 p-6">
            <h3 className="mb-2 text-base font-semibold text-flow-text-dark">
              02. Kelimeye Çift Tıklayın
            </h3>
            <p className="text-sm leading-relaxed text-flow-text-light">
              Okuma sırasında takıldığınız terime çift tıkladığınızda, içinde
              geçtiği cümle bağlamıyla birlikte çeviri hazırlanır.
            </p>
          </div>

          <div className="rounded-xl border border-flow-pink/70 bg-white/70 p-6">
            <h3 className="mb-2 text-base font-semibold text-flow-text-dark">
              03. Hesabınızla Eşitleyin
            </h3>
            <p className="text-sm leading-relaxed text-flow-text-light">
              Google hesabınızla giriş yaparak kelime defterinizi ve okuma
              ilerlemenizi tüm cihazlarınızda kalıcı olarak saklayın.
            </p>
          </div>
        </div>
      </section>

      <footer className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-flow-lilac/50 pt-8 text-xs text-flow-text-light sm:flex-row sm:items-center">
        <span>FlowAI · Yapay zekâ literatürü için odaklanmış okuma platformu</span>
        <div className="flex items-center gap-6">
          <Link to="/" className="hover:text-flow-text-dark">
            Makaleler
          </Link>
          <Link to="/vocabulary" className="hover:text-flow-text-dark">
            Kelime Defterim
          </Link>
        </div>
      </footer>
    </div>
  );
}
