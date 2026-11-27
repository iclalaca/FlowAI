/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { CustomArticleModal } from "./components/CustomArticleModal";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Header } from "./components/Header";
import { ReadingProvider } from "./context/ReadingContext";
import { HomePage } from "./pages/HomePage";
import { ReaderPage } from "./pages/ReaderPage";
import { VocabularyPage } from "./pages/VocabularyPage";

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ReadingProvider>
          <div className="min-h-screen bg-flow-bg text-flow-text-dark">
            <Header />
            <main>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/read/:id" element={<ReaderPage />} />
                <Route path="/vocabulary" element={<VocabularyPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <CustomArticleModal />
          </div>
        </ReadingProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
