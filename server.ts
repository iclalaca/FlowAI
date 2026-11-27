import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

interface TranslateRequestBody {
  word?: unknown;
  sentence?: unknown;
  articleTitle?: unknown;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "32kb" }));

  app.post("/api/translate", async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as TranslateRequestBody;
      const rawWord = typeof body.word === "string" ? body.word.trim() : "";
      const rawSentence =
        typeof body.sentence === "string" ? body.sentence.trim().slice(0, 600) : "";
      const rawTitle =
        typeof body.articleTitle === "string"
          ? body.articleTitle.trim().slice(0, 200)
          : "";

      if (!rawWord || rawWord.length > 80) {
        res.status(400).json({
          error: "Lütfen çevirmek için geçerli bir İngilizce kelime seçin.",
        });
        return;
      }

      const cleanWord = rawWord.replace(/^[^\p{L}\p{N}-]+|[^\p{L}\p{N}-]+$/gu, "");
      if (!cleanWord) {
        res.status(400).json({
          error: "Seçilen metin çevrilebilir bir kelime içermiyor.",
        });
        return;
      }

      const ai = getGeminiClient();

      const promptParts = [
        `Translate and explain the following English word or short term into Turkish in the context of AI & technology reading: "${cleanWord}".`,
      ];
      if (rawTitle) {
        promptParts.push(`Article title: "${rawTitle}".`);
      }
      if (rawSentence) {
        promptParts.push(`Surrounding sentence: "${rawSentence}".`);
      }
      promptParts.push(
        "Provide a natural Turkish translation (1-3 words), grammatical/domain label in Turkish, a concise contextual definition in Turkish (max 22 words), and a brief practical AI/tech usage note in Turkish (max 16 words)."
      );

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: promptParts.join(" "),
        config: {
          systemInstruction:
            "You are a bilingual Turkish-English AI and technology lexicographer. Always answer in clear, natural, modern Turkish tailored to software engineers and AI researchers. Keep responses concise so they fit comfortably in a compact reading tooltip.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              word: {
                type: Type.STRING,
                description: "Normalized English word or term.",
              },
              translation: {
                type: Type.STRING,
                description: "Primary contextual Turkish translation (1-3 words).",
              },
              partOfSpeech: {
                type: Type.STRING,
                description: "Short grammatical or domain label in Turkish (e.g. İsim · Yapay Zekâ, Fiil).",
              },
              contextualMeaning: {
                type: Type.STRING,
                description: "Concise contextual definition in Turkish (1 sentence).",
              },
              exampleNote: {
                type: Type.STRING,
                description: "Brief AI/tech domain usage nuance in Turkish.",
              },
            },
            required: [
              "word",
              "translation",
              "partOfSpeech",
              "contextualMeaning",
              "exampleNote",
            ],
          },
        },
      });

      const jsonText = (response.text ?? "").trim();
      if (!jsonText) {
        res.status(502).json({
          error: "Çeviri servisinden boş yanıt alındı. Lütfen tekrar deneyin.",
        });
        return;
      }

      const parsed = JSON.parse(jsonText) as {
        word: string;
        translation: string;
        partOfSpeech: string;
        contextualMeaning: string;
        exampleNote: string;
      };

      res.json({
        word: parsed.word || cleanWord,
        translation: parsed.translation,
        partOfSpeech: parsed.partOfSpeech,
        contextualMeaning: parsed.contextualMeaning,
        exampleNote: parsed.exampleNote,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "GEMINI_API_KEY_MISSING") {
        res.status(503).json({
          error:
            "Gemini API anahtarı yapılandırılmamış. Lütfen Ayarlar > Gizli Anahtarlar (Secrets) panelinden GEMINI_API_KEY değerini tanımlayın.",
        });
        return;
      }

      console.error("Translation API error:", error);
      res.status(500).json({
        error:
          "Bağlamsal çeviri şu anda alınamadı. Lütfen birkaç saniye sonra tekrar deneyin.",
      });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build artifacts not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FlowAI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start FlowAI server:", err);
  process.exit(1);
});
