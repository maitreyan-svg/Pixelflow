import React, { useState } from "react";
import {
  FileText,
  Copy,
  Download,
  Sparkles,
  Check,
  Globe,
  Sliders,
  Eye,
  Layers,
  FileCode,
  RefreshCw,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import {
  loadImage,
  readFileAsDataURL,
  downloadFile,
} from "../../utils/imageUtils";

interface OcrResponseData {
  text: string;
  detectedLanguage?: string;
  wordCount?: number;
  characterCount?: number;
  structuredData?: any;
}

export const ImageToTextOcr: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [originalDataUrl, setOriginalDataUrl] = useState<string>("");
  const [filename, setFilename] = useState<string>("ocr_document");

  // Options
  const [targetLanguage, setTargetLanguage] = useState<string>("Auto-Detect");
  const [extractMode, setExtractMode] = useState<"standard" | "structured" | "tables">("standard");

  // Processing state & Results
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [extractedText, setExtractedText] = useState<string>("");
  const [stats, setStats] = useState<{ words: number; chars: number; language: string }>({
    words: 0,
    chars: 0,
    language: "English",
  });
  const [copied, setCopied] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setFilename(file.name.replace(/\.[^/.]+$/, ""));
    const dataUrl = await readFileAsDataURL(file);
    setOriginalDataUrl(dataUrl);
    const img = await loadImage(dataUrl);
    setOriginalImage(img);
    setExtractedText("");
    setErrorMsg(null);
    runOcr(dataUrl, targetLanguage, extractMode);
  };

  const handleSample = async (url: string, name: string) => {
    setFilename(name.replace(/\.[^/.]+$/, ""));
    setOriginalDataUrl(url);
    const img = await loadImage(url);
    setOriginalImage(img);
    setExtractedText("");
    setErrorMsg(null);
    runOcr(url, targetLanguage, extractMode);
  };

  const runOcr = async (
    dataUrl: string,
    language: string,
    mode: "standard" | "structured" | "tables"
  ) => {
    setIsExtracting(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: dataUrl,
          language: language === "Auto-Detect" ? undefined : language,
          mode,
        }),
      });

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.error || "OCR extraction failed.");
      }

      const textResult = json.text || "";
      setExtractedText(textResult);

      const words = textResult.trim().split(/\s+/).filter(Boolean).length;
      const chars = textResult.length;
      setStats({
        words,
        chars,
        language: json.detectedLanguage || language,
      });
    } catch (err: any) {
      console.error("OCR Error:", err);
      setErrorMsg(
        err.message || "Failed to extract text. Please check your image or API key."
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const handleCopy = () => {
    if (!extractedText) return;
    navigator.clipboard.writeText(extractedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    if (!extractedText) return;
    const blob = new Blob([extractedText], { type: "text/plain;charset=utf-8" });
    downloadFile(blob, `${filename}_extracted.txt`);
  };

  const handleDownloadMd = () => {
    if (!extractedText) return;
    const blob = new Blob([extractedText], { type: "text/markdown;charset=utf-8" });
    downloadFile(blob, `${filename}_extracted.md`);
  };

  return (
    <div className="space-y-6">
      {!originalImage ? (
        <DropZone
          title="Upload document, receipt, or invoice for AI OCR"
          subtitle="Extract high-accuracy text, tabular data, and formatting in 50+ languages with Gemini AI"
          sampleCategory="document"
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Settings & Image View Left Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" /> Source Image & OCR Mode
                </h3>
                <button
                  onClick={() => {
                    setOriginalImage(null);
                    setOriginalDataUrl("");
                    setExtractedText("");
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  Change Image
                </button>
              </div>

              {/* Source Image Thumbnail */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 flex items-center justify-center max-h-56 overflow-hidden">
                <img
                  src={originalDataUrl}
                  alt="OCR Document"
                  className="max-h-52 object-contain rounded shadow-xs"
                />
              </div>

              {/* Extraction Mode */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Extraction Format</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => {
                      setExtractMode("standard");
                      if (originalDataUrl) runOcr(originalDataUrl, targetLanguage, "standard");
                    }}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      extractMode === "standard"
                        ? "bg-white text-blue-700 shadow-xs font-bold"
                        : "text-slate-600"
                    }`}
                  >
                    Clean Text
                  </button>
                  <button
                    onClick={() => {
                      setExtractMode("tables");
                      if (originalDataUrl) runOcr(originalDataUrl, targetLanguage, "tables");
                    }}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      extractMode === "tables"
                        ? "bg-white text-blue-700 shadow-xs font-bold"
                        : "text-slate-600"
                    }`}
                  >
                    Markdown Tables
                  </button>
                  <button
                    onClick={() => {
                      setExtractMode("structured");
                      if (originalDataUrl) runOcr(originalDataUrl, targetLanguage, "structured");
                    }}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      extractMode === "structured"
                        ? "bg-white text-blue-700 shadow-xs font-bold"
                        : "text-slate-600"
                    }`}
                  >
                    Key-Value JSON
                  </button>
                </div>
              </div>

              {/* Language Selection */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Recognition Language</label>
                <select
                  value={targetLanguage}
                  onChange={(e) => {
                    setTargetLanguage(e.target.value);
                    if (originalDataUrl) runOcr(originalDataUrl, e.target.value, extractMode);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 cursor-pointer"
                >
                  <option value="Auto-Detect">Auto-Detect Any Language</option>
                  <option value="English">English</option>
                  <option value="Spanish">Spanish (Español)</option>
                  <option value="French">French (Français)</option>
                  <option value="German">German (Deutsch)</option>
                  <option value="Chinese">Chinese (中文)</option>
                  <option value="Japanese">Japanese (日本語)</option>
                  <option value="Korean">Korean (한국어)</option>
                  <option value="Arabic">Arabic (العربية)</option>
                  <option value="Hindi">Hindi (हिन्दी)</option>
                  <option value="Portuguese">Portuguese (Português)</option>
                  <option value="Russian">Russian (Русский)</option>
                </select>
              </div>

              {/* Rerun Button */}
              <button
                onClick={() => runOcr(originalDataUrl, targetLanguage, extractMode)}
                disabled={isExtracting}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isExtracting ? "animate-spin" : ""}`} />
                <span>{isExtracting ? "Extracting Text..." : "Re-scan with Current Settings"}</span>
              </button>
            </div>
          </div>

          {/* Results Right Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col h-full min-h-[460px]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Extracted Text Result
                  </span>
                  {stats.words > 0 && (
                    <div className="flex gap-2 text-[11px] font-mono text-slate-500">
                      <span>{stats.words} words</span>
                      <span>•</span>
                      <span>{stats.chars} chars</span>
                    </div>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopy}
                    disabled={!extractedText}
                    className="p-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleDownloadTxt}
                    disabled={!extractedText}
                    className="p-1.5 px-2.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>TXT</span>
                  </button>

                  <button
                    onClick={handleDownloadMd}
                    disabled={!extractedText}
                    className="p-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FileCode className="w-3.5 h-3.5" />
                    <span>MD</span>
                  </button>
                </div>
              </div>

              {/* Text Area / Loading */}
              <div className="flex-1 mt-4 relative flex flex-col">
                {isExtracting ? (
                  <div className="flex-1 min-h-[300px] flex flex-col items-center justify-center space-y-3 bg-slate-50 rounded-xl border border-slate-200">
                    <Sparkles className="w-8 h-8 text-blue-600 animate-bounce" />
                    <p className="text-sm font-semibold text-slate-700">
                      Analyzing image with Gemini Vision AI...
                    </p>
                    <p className="text-xs text-slate-400">
                      Detecting typography, tables, and document layout
                    </p>
                  </div>
                ) : errorMsg ? (
                  <div className="flex-1 min-h-[300px] flex flex-col items-center justify-center p-6 bg-rose-50 text-rose-800 rounded-xl border border-rose-200 text-center space-y-2">
                    <p className="text-sm font-bold">Extraction Error</p>
                    <p className="text-xs">{errorMsg}</p>
                    <button
                      onClick={() => runOcr(originalDataUrl, targetLanguage, extractMode)}
                      className="mt-2 px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold"
                    >
                      Try Again
                    </button>
                  </div>
                ) : (
                  <textarea
                    value={extractedText}
                    onChange={(e) => setExtractedText(e.target.value)}
                    placeholder="Extracted text will appear here. You can also edit the content directly before downloading."
                    className="w-full flex-1 min-h-[320px] p-4 text-xs font-mono text-slate-800 bg-slate-50/60 rounded-xl border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none leading-relaxed"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
