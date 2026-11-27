import { ArrowRight, BookMarked, Check, LogIn, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useReading } from "../context/ReadingContext";

export function VocabularyPage() {
  const {
    user,
    authReady,
    authLoading,
    signInWithGoogle,
    savedWords,
    removeVocabularyWord,
  } = useReading();

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 md:py-14">
      <header className="mb-8 border-b border-flow-lilac/50 pb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-flow-text-dark">
              Kelime Defterim
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-flow-text-light">
              Okuma sırasında çift tıklayarak kaydettiğiniz İngilizce yapay zekâ
              terimleri ve bağlamsal Türkçe karşılıkları.
            </p>
          </div>

          {authReady && user && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-flow-text-dark">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Firestore ile senkronize</span>
            </div>
          )}
        </div>
      </header>

      {authReady && !user && (
        <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-xl border border-flow-blue/90 bg-flow-blue/20 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-flow-text-dark">
              Kelime defterinizi tüm cihazlarınızda saklayın
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-flow-text-light">
              Şu anda kayıtlarınız yalnızca bu tarayıcıda tutuluyor. Google ile
              giriş yaptığınızda defteriniz buluta taşınır.
            </p>
          </div>
          <button
            type="button"
            disabled={authLoading}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-flow-text-dark px-4 py-2 text-xs font-semibold text-flow-bg transition-colors hover:bg-flow-text-dark/90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{authLoading ? "Bağlanıyor..." : "Google ile Giriş Yap"}</span>
          </button>
        </div>
      )}

      {savedWords.length === 0 ? (
        <div className="rounded-2xl border border-flow-lilac/70 bg-flow-lilac/15 p-10 text-center">
          <BookMarked
            className="mx-auto mb-3 h-7 w-7 text-flow-text-dark"
            aria-hidden="true"
          />
          <h2 className="mb-2 text-lg font-semibold text-flow-text-dark">
            Henüz kaydedilmiş kelime yok
          </h2>
          <p className="mx-auto mb-6 max-w-md text-sm leading-relaxed text-flow-text-light">
            Bir makaleyi okurken bilmediğiniz kelimeye çift tıklayın ve açılan
            balondaki Deftere Kaydet düğmesini kullanın.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg bg-flow-text-dark px-5 py-2.5 text-xs font-semibold text-flow-bg transition-colors hover:bg-flow-text-dark/90"
          >
            <span>Makalelere Göz At</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {savedWords.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-flow-blue/80 bg-white/80 p-5"
            >
              <div>
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-medium text-flow-text-light">
                      {item.word} · {item.partOfSpeech}
                    </span>
                    <h2 className="mt-0.5 text-lg font-bold text-flow-text-dark">
                      {item.translation}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => void removeVocabularyWord(item.id)}
                    aria-label={`${item.word} kelimesini sil`}
                    className="rounded-md p-1.5 text-flow-text-light transition-colors hover:bg-flow-pink/35 hover:text-flow-text-dark cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="text-sm leading-relaxed text-flow-text-dark/90">
                  {item.contextualMeaning}
                </p>

                {item.sentence && (
                  <p className="mt-3 rounded-lg bg-flow-lilac/20 px-3 py-2 font-serif text-xs italic leading-relaxed text-flow-text-light">
                    “{item.sentence}”
                  </p>
                )}
              </div>

              <div className="mt-4 border-t border-flow-lilac/40 pt-3">
                <Link
                  to={`/read/${item.articleId}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-flow-text-dark hover:underline"
                >
                  <span className="max-w-[260px] truncate">
                    {item.articleTitle}
                  </span>
                  <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
