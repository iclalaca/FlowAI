import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Beklenmeyen bir uygulama hatası oluştu.",
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Application ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const isQuotaError = this.state.message.includes("Quota exceeded");
      return (
        <div className="flex min-h-screen items-center justify-center bg-flow-bg px-6 py-16 text-flow-text-dark">
          <div className="w-full max-w-md rounded-2xl border border-flow-pink/80 bg-white p-8 shadow-lg">
            <h1 className="mb-2 text-xl font-bold text-flow-text-dark">
              Bir sorun oluştu
            </h1>
            <p className="mb-6 text-sm leading-relaxed text-flow-text-light">
              {isQuotaError
                ? "Günlük ücretsiz Firestore okuma/yazma kotasına ulaşıldı. Kota ertesi gün sıfırlanacaktır."
                : "Veriler yüklenirken beklenmeyen bir hata meydana geldi. Sayfayı yenileyerek tekrar deneyebilirsiniz."}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-flow-text-dark px-5 py-2.5 text-xs font-semibold text-flow-bg transition-colors hover:bg-flow-text-dark/90 cursor-pointer"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
