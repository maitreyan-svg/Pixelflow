import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Support large image payloads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Lazy initialize GenAI
function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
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

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API: Image-to-Text OCR with Gemini
app.post("/api/ocr", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg", mode = "standard", language = "auto" } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64 data" });
    }

    // Clean base64 string if it contains data prefix
    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");

    const ai = getGenAI();

    let systemPrompt = `You are a high-precision OCR and document analysis engine.
Extract all visible text from the image accurately, preserving logical paragraphs, bullet points, headers, tables, numbers, and layout structure.
If there are tables, format them using clean markdown tables.
If handwriting is present, transcribe it as faithfully as possible.
Also detect the primary language(s) and provide a concise 1-sentence summary of the document content.`;

    if (mode === "receipt") {
      systemPrompt += ` This is a receipt/invoice. Specifically extract merchant name, date, itemized rows with prices, subtotal, tax, and total.`;
    } else if (mode === "code") {
      systemPrompt += ` This is a code screenshot. Extract strictly pure source code in markdown code blocks with correct indentation.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: [
        {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: mimeType || "image/jpeg",
              },
            },
            {
              text: `Please extract all text from this image. Output JSON with format:
{
  "extractedText": "The full transcribed text in markdown with preserved structure",
  "language": "Detected language name",
  "wordCount": 123,
  "confidence": "High / Medium / Low",
  "summary": "Brief 1-sentence summary of what this text/document is",
  "keyDetails": ["List of key points, items, numbers or entities detected"]
}`,
            },
          ],
        },
      ],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
      },
    });

    const responseText = response.text || "{}";
    let parsedResult;
    try {
      parsedResult = JSON.parse(responseText);
    } catch {
      parsedResult = {
        extractedText: responseText,
        language: "Detected",
        wordCount: responseText.split(/\s+/).length,
        confidence: "High",
        summary: "Extracted document content",
        keyDetails: [],
      };
    }

    res.json({ success: true, data: parsedResult });
  } catch (error: any) {
    console.error("OCR API error:", error);
    res.status(500).json({
      error: error.message || "Failed to process OCR request",
    });
  }
});

// API: AI Subject & Background Analysis / Edge Guidance
app.post("/api/ai-segment-analysis", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/jpeg" } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64 data" });
    }

    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, "");
    const ai = getGenAI();

    const response = await ai.models.generateContent({
      model: "gemini-3.7-flash",
      contents: [
        {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: mimeType || "image/jpeg",
              },
            },
            {
              text: `Analyze the primary subject in this photo for background removal and passport photo fitting.
Return JSON with:
{
  "subjectType": "person | product | animal | vehicle | document | graphic | scenery",
  "mainSubjectDescription": "Short description of the primary foreground subject",
  "backgroundType": "solid | studio | natural | indoor | cluttered | transparent",
  "passportCompliance": {
    "isSinglePerson": boolean,
    "faceCentered": boolean,
    "goodLighting": boolean,
    "recommendedCropZoom": number (suggested zoom 1.0 to 1.8),
    "notes": "Advice for passport photo standardization"
  },
  "suggestedMattingMode": "portrait | product | high-contrast | general"
}`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    const result = JSON.parse(response.text || "{}");
    res.json({ success: true, data: result });
  } catch (error: any) {
    console.error("Analysis API error:", error);
    res.status(500).json({ error: error.message || "Failed to analyze image" });
  }
});

// Vite middleware & Static server setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Toolbox Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
