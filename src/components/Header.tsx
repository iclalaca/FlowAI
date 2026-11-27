import { LogIn, LogOut } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useReading } from "../context/ReadingContext";

export function Header() {
  const {
    user,
    authReady,
    authLoading,
    signInWithGoogle,
    signOutUser,
    savedWords,
  } = useReading();
  const location = useLocation();
  const navigate = useNavigate();

  const handleHowItWorksClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (location.pathname !== "/") {
      e.preventDefault();
      navigate("/#nasil-calisir");
      setTimeout(() => {
        document
          .getElementById("nasil-calisir")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    } else {
      e.preventDefault();
      document
        .getElementById("nasil-calisir")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const displayLabel =
    user?.displayName?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "Hesabım";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-flow-lilac/50 bg-flow-bg/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-6 py-3.5">
        <Link
          to="/"
          className="inline-flex items-center text-xl font-bold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-flow-text-dark rounded-md"
        >
          <span className="text-flow-text-dark">Flow</span>
          <span className="ml-0.5 rounded-md bg-flow-lilac px-1.5 py-0.5 text-flow-text-dark">
            AI
          </span>
        </Link>

        <nav
          aria-label="Ana gezinme"
          className="flex items-center gap-4 md:gap-7 text-xs sm:text-sm font-medium text-flow-text-light"
        >
          <Link
            to="/"
            className={`hidden sm:inline-block whitespace-nowrap shrink-0 transition-colors hover:text-flow-text-dark ${
              location.pathname === "/"
                ? "text-flow-text-dark underline decoration-flow-pink decoration-2 underline-offset-8"
                : ""
            }`}
          >
            Makaleler
          </Link>
          <Link
            to="/vocabulary"
            className={`whitespace-nowrap shrink-0 tabular-nums transition-colors hover:text-flow-text-dark ${
              location.pathname === "/vocabulary"
                ? "text-flow-text-dark underline decoration-flow-blue decoration-2 underline-offset-8"
                : ""
            }`}
          >
            Kelime Defterim{savedWords.length > 0 ? ` (${savedWords.length})` : ""}
          </Link>
          <a
            href="/#nasil-calisir"
            onClick={handleHowItWorksClick}
            className="hidden md:inline-block whitespace-nowrap shrink-0 transition-colors hover:text-flow-text-dark"
          >
            Nasıl Çalışır
          </a>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {!authReady ? (
            <div className="h-8 w-28 rounded-lg bg-flow-lilac/30" />
          ) : user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              title={`${user.email ?? ""} hesabından çıkış yap`}
              className="inline-flex items-center gap-2 rounded-lg border border-flow-lilac bg-white px-3.5 py-2 text-xs font-semibold text-flow-text-dark transition-colors hover:bg-flow-lilac/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow-text-dark whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="max-w-[110px] truncate">{displayLabel}</span>
              <LogOut className="h-3.5 w-3.5 text-flow-text-light" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-flow-text-dark px-4 py-2 text-xs font-semibold text-flow-bg transition-colors hover:bg-flow-text-dark/90 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-flow-text-dark whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{authLoading ? "Bağlanıyor..." : "Google ile Giriş"}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
