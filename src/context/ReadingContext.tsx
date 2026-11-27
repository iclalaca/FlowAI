import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { v4 as uuidv4 } from "uuid";
import { INITIAL_ARTICLES } from "../data/articles";
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from "../firebase";
import {
  Article,
  ArticleCategory,
  SavedVocabularyItem,
  WordTranslation,
} from "../types/article";

interface NewArticleInput {
  title: string;
  source?: string;
  category: ArticleCategory;
  content: string;
}

interface ReadingContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  articles: Article[];
  readArticleIds: string[];
  savedWords: SavedVocabularyItem[];
  isCustomModalOpen: boolean;
  setCustomModalOpen: (open: boolean) => void;
  getArticleById: (id: string) => Article | undefined;
  addCustomArticle: (input: NewArticleInput) => Promise<Article>;
  deleteCustomArticle: (id: string) => Promise<void>;
  markArticleAsRead: (id: string) => Promise<void>;
  saveVocabularyWord: (
    translation: WordTranslation,
    meta: { articleId: string; articleTitle: string; sentence: string }
  ) => Promise<void>;
  removeVocabularyWord: (id: string) => Promise<void>;
  isWordSaved: (word: string, articleId?: string) => boolean;
}

const ReadingContext = createContext<ReadingContextValue | null>(null);

const STORAGE_KEYS = {
  CUSTOM_ARTICLES: "flowai_custom_articles_v1",
  READ_IDS: "flowai_read_ids_v1",
  SAVED_WORDS: "flowai_saved_words_v1",
};

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 120);
  return cleaned && VALID_ID_REGEX.test(cleaned)
    ? cleaned
    : `${prefix}-${uuidv4().slice(0, 8)}`;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === "string") {
    return value;
  }
  return new Date().toISOString();
}

function readGuestCustomArticles(): Article[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_ARTICLES);
    return raw ? (JSON.parse(raw) as Article[]) : [];
  } catch {
    return [];
  }
}

function readGuestReadIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.READ_IDS);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function readGuestSavedWords(): SavedVocabularyItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SAVED_WORDS);
    return raw ? (JSON.parse(raw) as SavedVocabularyItem[]) : [];
  } catch {
    return [];
  }
}

export function ReadingProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [guestCustomArticles, setGuestCustomArticles] = useState<Article[]>(
    readGuestCustomArticles
  );
  const [guestReadIds, setGuestReadIds] = useState<string[]>(readGuestReadIds);
  const [guestSavedWords, setGuestSavedWords] = useState<SavedVocabularyItem[]>(
    readGuestSavedWords
  );

  const [cloudCustomArticles, setCloudCustomArticles] = useState<Article[]>([]);
  const [cloudReadIds, setCloudReadIds] = useState<string[]>([]);
  const [cloudSavedWords, setCloudSavedWords] = useState<SavedVocabularyItem[]>(
    []
  );

  const [isCustomModalOpen, setCustomModalOpen] = useState(false);

  const syncUserProfile = useCallback(async (firebaseUser: User) => {
    const profilePath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, "users", firebaseUser.uid);
    const displayName = (
      firebaseUser.displayName?.trim() ||
      firebaseUser.email?.split("@")[0] ||
      "FlowAI Okuru"
    ).slice(0, 120);
    const email = (firebaseUser.email?.trim() || "user@flowai.local").slice(
      0,
      200
    );

    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          uid: firebaseUser.uid,
          displayName,
          email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(userRef, {
          displayName,
          email,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  }, []);

  const migrateGuestDataToFirestore = useCallback(
    async (firebaseUser: User) => {
      const localArticles = readGuestCustomArticles();
      const localReadIds = readGuestReadIds();
      const localWords = readGuestSavedWords();

      if (
        localArticles.length === 0 &&
        localReadIds.length === 0 &&
        localWords.length === 0
      ) {
        return;
      }

      for (const art of localArticles) {
        const safeId = sanitizeId(art.id, "custom");
        const path = `users/${firebaseUser.uid}/customArticles/${safeId}`;
        const paragraphs = (art.paragraphs ?? [])
          .map((p) => p.trim().slice(0, 5000))
          .filter(Boolean)
          .slice(0, 50);

        if (paragraphs.length === 0) continue;

        try {
          const ref = doc(db, "users", firebaseUser.uid, "customArticles", safeId);
          const existingSnap = await getDoc(ref);
          if (!existingSnap.exists()) {
            await setDoc(ref, {
              id: safeId,
              userId: firebaseUser.uid,
              title: (art.title || "Başlıksız Metin").trim().slice(0, 200),
              summary: (art.summary || paragraphs[0]).trim().slice(0, 400),
              source: (art.source || "Kişisel Metin").trim().slice(0, 100),
              readingTime: (art.readingTime || "1 dk okuma").trim().slice(0, 40),
              category: art.category,
              publishedDate: (art.publishedDate || "Özel").trim().slice(0, 30),
              accentTone: art.accentTone === "blue" ? "blue" : "lilac",
              paragraphs,
              createdAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      for (const articleId of localReadIds) {
        if (!VALID_ID_REGEX.test(articleId) || articleId.length > 128) continue;
        const path = `users/${firebaseUser.uid}/readArticles/${articleId}`;
        try {
          const ref = doc(db, "users", firebaseUser.uid, "readArticles", articleId);
          const existingSnap = await getDoc(ref);
          if (!existingSnap.exists()) {
            await setDoc(ref, {
              articleId,
              userId: firebaseUser.uid,
              readAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      for (const item of localWords) {
        const safeId = sanitizeId(item.id, "word");
        const safeArticleId = sanitizeId(item.articleId, "article");
        const path = `users/${firebaseUser.uid}/vocabulary/${safeId}`;
        try {
          const ref = doc(db, "users", firebaseUser.uid, "vocabulary", safeId);
          const existingSnap = await getDoc(ref);
          if (!existingSnap.exists()) {
            await setDoc(ref, {
              id: safeId,
              userId: firebaseUser.uid,
              word: item.word.trim().slice(0, 80),
              translation: item.translation.trim().slice(0, 120),
              partOfSpeech: (item.partOfSpeech || "Teknik Terim")
                .trim()
                .slice(0, 80),
              contextualMeaning: item.contextualMeaning.trim().slice(0, 500),
              exampleNote: (item.exampleNote || "").trim().slice(0, 400),
              articleId: safeArticleId,
              articleTitle: (item.articleTitle || "Makale").trim().slice(0, 200),
              sentence: (item.sentence || "").trim().slice(0, 600),
              savedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      try {
        localStorage.removeItem(STORAGE_KEYS.CUSTOM_ARTICLES);
        localStorage.removeItem(STORAGE_KEYS.READ_IDS);
        localStorage.removeItem(STORAGE_KEYS.SAVED_WORDS);
      } catch {
        // Ignore storage errors
      }
      setGuestCustomArticles([]);
      setGuestReadIds([]);
      setGuestSavedWords([]);
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void (async () => {
          try {
            await syncUserProfile(firebaseUser);
            await migrateGuestDataToFirestore(firebaseUser);
          } catch (error) {
            console.error("Profile or guest data sync error:", error);
          }
        })();
      } else {
        setCloudCustomArticles([]);
        setCloudReadIds([]);
        setCloudSavedWords([]);
      }
    });

    return () => unsubscribe();
  }, [migrateGuestDataToFirestore, syncUserProfile]);

  useEffect(() => {
    if (!authReady || !user) return;

    const customArticlesPath = `users/${user.uid}/customArticles`;
    const customArticlesQuery = query(
      collection(db, "users", user.uid, "customArticles"),
      where("userId", "==", user.uid)
    );
    const unsubArticles = onSnapshot(
      customArticlesQuery,
      (snapshot) => {
        const items: Article[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: String(d.id || docSnap.id),
            title: String(d.title || ""),
            summary: String(d.summary || ""),
            source: String(d.source || "Kişisel Metin"),
            readingTime: String(d.readingTime || "1 dk okuma"),
            category: d.category as ArticleCategory,
            publishedDate: String(d.publishedDate || "Özel"),
            accentTone: d.accentTone === "blue" ? "blue" : "lilac",
            paragraphs: Array.isArray(d.paragraphs)
              ? d.paragraphs.map(String)
              : [],
            isCustom: true,
          };
        });
        setCloudCustomArticles(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, customArticlesPath);
        } catch {
          setAuthError("Özel makaleler senkronize edilirken bir hata oluştu.");
        }
      }
    );

    const readArticlesPath = `users/${user.uid}/readArticles`;
    const readArticlesQuery = query(
      collection(db, "users", user.uid, "readArticles"),
      where("userId", "==", user.uid)
    );
    const unsubRead = onSnapshot(
      readArticlesQuery,
      (snapshot) => {
        setCloudReadIds(
          snapshot.docs.map((docSnap) =>
            String(docSnap.data().articleId || docSnap.id)
          )
        );
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, readArticlesPath);
        } catch {
          setAuthError("Okuma geçmişi senkronize edilirken bir hata oluştu.");
        }
      }
    );

    const vocabularyPath = `users/${user.uid}/vocabulary`;
    const vocabularyQuery = query(
      collection(db, "users", user.uid, "vocabulary"),
      where("userId", "==", user.uid)
    );
    const unsubVocab = onSnapshot(
      vocabularyQuery,
      (snapshot) => {
        const items: SavedVocabularyItem[] = snapshot.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: String(d.id || docSnap.id),
              word: String(d.word || ""),
              translation: String(d.translation || ""),
              partOfSpeech: String(d.partOfSpeech || ""),
              contextualMeaning: String(d.contextualMeaning || ""),
              exampleNote: String(d.exampleNote || ""),
              articleId: String(d.articleId || ""),
              articleTitle: String(d.articleTitle || ""),
              sentence: String(d.sentence || ""),
              savedAt: timestampToIso(d.savedAt),
            };
          })
          .sort(
            (a, b) =>
              new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
          );
        setCloudSavedWords(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, vocabularyPath);
        } catch {
          setAuthError("Kelime defteri senkronize edilirken bir hata oluştu.");
        }
      }
    );

    return () => {
      unsubArticles();
      unsubRead();
      unsubVocab();
    };
  }, [authReady, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOM_ARTICLES,
        JSON.stringify(guestCustomArticles)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [guestCustomArticles, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(STORAGE_KEYS.READ_IDS, JSON.stringify(guestReadIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [guestReadIds, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(
        STORAGE_KEYS.SAVED_WORDS,
        JSON.stringify(guestSavedWords)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [guestSavedWords, user]);

  const signInWithGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code: unknown }).code)
          : "";
      if (code === "auth/popup-closed-by-user") {
        setAuthError(null);
      } else {
        setAuthError(
          "Google ile giriş yapılırken bir sorun oluştu. Lütfen tekrar deneyin."
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  const customArticles = user ? cloudCustomArticles : guestCustomArticles;
  const readArticleIds = user ? cloudReadIds : guestReadIds;
  const savedWords = user ? cloudSavedWords : guestSavedWords;

  const articles = [...customArticles, ...INITIAL_ARTICLES];

  const getArticleById = (id: string) =>
    articles.find((article) => article.id === id);

  const addCustomArticle = async (input: NewArticleInput): Promise<Article> => {
    const paragraphs = input.content
      .split(/\n\s*\n|\n/)
      .map((p) => p.trim().slice(0, 5000))
      .filter(Boolean)
      .slice(0, 50);

    const safeParagraphs =
      paragraphs.length > 0
        ? paragraphs
        : [input.content.trim().slice(0, 5000)];

    const wordCount = safeParagraphs.join(" ").split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(wordCount / 180));

    const firstParagraph = safeParagraphs[0];
    const rawSummary =
      firstParagraph.length > 155
        ? `${firstParagraph.slice(0, 152).trim()}...`
        : firstParagraph;

    const id = `custom-${uuidv4().slice(0, 8)}`;
    const newArticle: Article = {
      id,
      title: input.title.trim().slice(0, 200),
      summary: rawSummary.slice(0, 400),
      source: (input.source?.trim() || "Kişisel Metin").slice(0, 100),
      readingTime: `${minutes} dk okuma`.slice(0, 40),
      category: input.category,
      publishedDate: "Özel",
      accentTone: customArticles.length % 2 === 0 ? "blue" : "lilac",
      paragraphs: safeParagraphs,
      isCustom: true,
    };

    if (user) {
      const path = `users/${user.uid}/customArticles/${id}`;
      try {
        await setDoc(doc(db, "users", user.uid, "customArticles", id), {
          id: newArticle.id,
          userId: user.uid,
          title: newArticle.title,
          summary: newArticle.summary,
          source: newArticle.source,
          readingTime: newArticle.readingTime,
          category: newArticle.category,
          publishedDate: newArticle.publishedDate,
          accentTone: newArticle.accentTone,
          paragraphs: newArticle.paragraphs,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      setGuestCustomArticles((prev) => [newArticle, ...prev]);
    }

    return newArticle;
  };

  const deleteCustomArticle = async (id: string) => {
    if (user) {
      const path = `users/${user.uid}/customArticles/${id}`;
      try {
        await deleteDoc(doc(db, "users", user.uid, "customArticles", id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    } else {
      setGuestCustomArticles((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const markArticleAsRead = async (id: string) => {
    if (readArticleIds.includes(id)) return;

    if (user) {
      if (!VALID_ID_REGEX.test(id) || id.length > 128) return;
      const path = `users/${user.uid}/readArticles/${id}`;
      try {
        await setDoc(doc(db, "users", user.uid, "readArticles", id), {
          articleId: id,
          userId: user.uid,
          readAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      setGuestReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    }
  };

  const saveVocabularyWord = async (
    translation: WordTranslation,
    meta: { articleId: string; articleTitle: string; sentence: string }
  ) => {
    const normalized = translation.word.toLowerCase();
    const exists = savedWords.some(
      (item) =>
        item.word.toLowerCase() === normalized &&
        item.articleId === meta.articleId
    );
    if (exists) return;

    const id = `word-${uuidv4().slice(0, 12)}`;
    const safeArticleId = sanitizeId(meta.articleId, "article");

    const payload = {
      id,
      word: translation.word.trim().slice(0, 80),
      translation: translation.translation.trim().slice(0, 120),
      partOfSpeech: (translation.partOfSpeech || "Teknik Terim")
        .trim()
        .slice(0, 80),
      contextualMeaning: translation.contextualMeaning.trim().slice(0, 500),
      exampleNote: (translation.exampleNote || "").trim().slice(0, 400),
      articleId: safeArticleId,
      articleTitle: (meta.articleTitle || "Makale").trim().slice(0, 200),
      sentence: (meta.sentence || "").trim().slice(0, 600),
    };

    if (user) {
      const path = `users/${user.uid}/vocabulary/${id}`;
      try {
        await setDoc(doc(db, "users", user.uid, "vocabulary", id), {
          ...payload,
          userId: user.uid,
          savedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    } else {
      const entry: SavedVocabularyItem = {
        ...payload,
        savedAt: new Date().toISOString(),
      };
      setGuestSavedWords((prev) => [entry, ...prev]);
    }
  };

  const removeVocabularyWord = async (id: string) => {
    if (user) {
      const path = `users/${user.uid}/vocabulary/${id}`;
      try {
        await deleteDoc(doc(db, "users", user.uid, "vocabulary", id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    } else {
      setGuestSavedWords((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const isWordSaved = (word: string, articleId?: string) => {
    const normalized = word.toLowerCase();
    return savedWords.some(
      (item) =>
        item.word.toLowerCase() === normalized &&
        (!articleId || item.articleId === articleId)
    );
  };

  return (
    <ReadingContext.Provider
      value={{
        user,
        authReady,
        authLoading,
        authError,
        signInWithGoogle,
        signOutUser,
        articles,
        readArticleIds,
        savedWords,
        isCustomModalOpen,
        setCustomModalOpen,
        getArticleById,
        addCustomArticle,
        deleteCustomArticle,
        markArticleAsRead,
        saveVocabularyWord,
        removeVocabularyWord,
        isWordSaved,
      }}
    >
      {children}
    </ReadingContext.Provider>
  );
}

export function useReading(): ReadingContextValue {
  const ctx = useContext(ReadingContext);
  if (!ctx) {
    throw new Error("useReading must be used inside a ReadingProvider");
  }
  return ctx;
}
