import React, { useState, useEffect, useRef } from "react";
import {
  Minimize2,
  Download,
  Sliders,
  Sparkles,
  TrendingDown,
  FileCheck,
  Split,
  Eye,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import { CompareSlider } from "../common/CompareSlider";
import {
  loadImage,
  readFileAsDataURL,
  compressImageToCanvas,
  downloadFile,
  formatBytes,
} from "../../utils/imageUtils";

export const ImageCompressor: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [originalDataUrl, setOriginalDataUrl] = useState<string>("");
  const [filename, setFilename] = useState<string>("compressed_image");
  const [originalSize, setOriginalSize] = useState<number>(0);

  // Compression Mode
  const [compressMode, setCompressMode] = useState<"quality" | "target">("quality");
  const [quality, setQuality] = useState<number>(75);
  const [targetKb, setTargetKb] = useState<number>(200);
  const [format, setFormat] = useState<"image/jpeg" | "image/webp" | "image/png">("image/jpeg");
  const [maxDimension, setMaxDimension] = useState<number>(0); // 0 = original

  // Comparison View
  const [viewMode, setViewMode] = useState<"split" | "side">("split");

  // Output
  const [compressedDataUrl, setCompressedDataUrl] = useState<string>("");
  const [compressedSize, setCompressedSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setFilename(file.name.replace(/\.[^/.]+$/, ""));
    setOriginalSize(file.size);
    const dataUrl = await readFileAsDataURL(file);
    setOriginalDataUrl(dataUrl);
    const img = await loadImage(dataUrl);
    setOriginalImage(img);

    // Default target KB to half of original size if large
    if (file.size > 200 * 1024) {
      setTargetKb(Math.round(file.size / 2048));
    }
  };

  const handleSample = async (url: string, name: string) => {
    setFilename(name.replace(/\.[^/.]+$/, ""));
    const dataUrl = url;
    setOriginalDataUrl(dataUrl);
    const img = await loadImage(dataUrl);
    setOriginalImage(img);
    const estimatedSize = 980 * 1024;
    setOriginalSize(estimatedSize);
    setTargetKb(250);
  };

  // Perform compression
  useEffect(() => {
    if (!originalImage) return;

    setIsProcessing(true);
    const timer = setTimeout(async () => {
      try {
        const res = await compressImageToCanvas(originalImage, {
          quality: quality / 100,
          targetSizeBytes: compressMode === "target" ? targetKb * 1024 : undefined,
          mimeType: format,
          maxWidth: maxDimension > 0 ? maxDimension : undefined,
          maxHeight: maxDimension > 0 ? maxDimension : undefined,
        });
        setCompressedDataUrl(res.dataUrl);
        setCompressedSize(res.sizeBytes);
      } catch (err) {
        console.error("Compression error:", err);
      } finally {
        setIsProcessing(false);
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [originalImage, compressMode, quality, targetKb, format, maxDimension]);

  const savedPercent =
    originalSize > 0 && compressedSize > 0
      ? Math.max(0, Math.round(((originalSize - compressedSize) / originalSize) * 100))
      : 0;

  const handleDownload = () => {
    if (!compressedDataUrl) return;
    const ext = format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
    downloadFile(compressedDataUrl, `${filename}_compressed.${ext}`);
  };

  return (
    <div className="space-y-6">
      {!originalImage ? (
        <DropZone
          title="Upload image to compress"
          subtitle="Reduce file size up to 90% with lossy/lossless sliders or exact target KB"
          sampleCategory="product"
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Left Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-600" /> Compression Controls
                </h3>
                <button
                  onClick={() => {
                    setOriginalImage(null);
                    setOriginalDataUrl("");
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  Change Image
                </button>
              </div>

              {/* Mode Tabs */}
              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setCompressMode("quality")}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    compressMode === "quality"
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Quality Slider
                </button>
                <button
                  onClick={() => setCompressMode("target")}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    compressMode === "target"
                      ? "bg-white text-blue-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Target File Size (KB)
                </button>
              </div>

              {/* Mode Controls */}
              {compressMode === "quality" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">Quality Level</label>
                    <span className="text-sm font-bold text-blue-600 font-mono">{quality}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="98"
                    value={quality}
                    onChange={(e) => setQuality(parseInt(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <div className="flex justify-between gap-1">
                    {[
                      { l: "High (85%)", v: 85 },
                      { l: "Medium (65%)", v: 65 },
                      { l: "Small (40%)", v: 40 },
                      { l: "Tiny (20%)", v: 20 },
                    ].map((btn) => (
                      <button
                        key={btn.v}
                        type="button"
                        onClick={() => setQuality(btn.v)}
                        className={`px-2 py-1 text-[11px] rounded-lg font-medium border transition-colors cursor-pointer ${
                          quality === btn.v
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {btn.l}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="text-xs font-semibold text-slate-700">
                    Target Max File Size
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="10"
                      max="10000"
                      value={targetKb}
                      onChange={(e) => setTargetKb(parseInt(e.target.value) || 50)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white font-mono font-bold text-blue-600"
                    />
                    <span className="text-xs font-bold text-slate-500">KB</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[50, 100, 200, 500, 1000].map((kb) => (
                      <button
                        key={kb}
                        type="button"
                        onClick={() => setTargetKb(kb)}
                        className={`px-2.5 py-1 text-xs rounded-lg font-medium border cursor-pointer ${
                          targetKb === kb
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {kb >= 1000 ? `${kb / 1000} MB` : `${kb} KB`}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Format Selection */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-600">Output Format</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setFormat("image/jpeg")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      format === "image/jpeg"
                        ? "bg-white text-blue-700 shadow-xs font-semibold"
                        : "text-slate-600"
                    }`}
                  >
                    JPEG (JPG)
                  </button>
                  <button
                    onClick={() => setFormat("image/webp")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      format === "image/webp"
                        ? "bg-white text-blue-700 shadow-xs font-semibold"
                        : "text-slate-600"
                    }`}
                  >
                    WEBP (Compact)
                  </button>
                  <button
                    onClick={() => setFormat("image/png")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      format === "image/png"
                        ? "bg-white text-blue-700 shadow-xs font-semibold"
                        : "text-slate-600"
                    }`}
                  >
                    PNG (Lossless)
                  </button>
                </div>
              </div>

              {/* Resolution constraint optional */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <label className="text-xs font-medium text-slate-600">Max Dimension Constraint</label>
                <select
                  value={maxDimension}
                  onChange={(e) => setMaxDimension(parseInt(e.target.value))}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
                >
                  <option value="0">Original Resolution ({originalImage.width} x {originalImage.height} px)</option>
                  <option value="1920">Max 1920px (Full HD)</option>
                  <option value="1280">Max 1280px (HD)</option>
                  <option value="800">Max 800px (Web Optimized)</option>
                </select>
              </div>

              {/* Compression Stats Box */}
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Original Size:</span>
                  <span className="font-mono font-medium text-slate-800">
                    {formatBytes(originalSize)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Compressed:</span>
                  <span className="font-mono font-bold text-emerald-700">
                    {formatBytes(compressedSize)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-emerald-200/60">
                  <span className="font-semibold text-emerald-800 flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Total Saved:
                  </span>
                  <span className="font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md font-mono">
                    {savedPercent}% Reduction
                  </span>
                </div>
              </div>

              {/* Download CTA */}
              <button
                onClick={handleDownload}
                disabled={!compressedDataUrl || isProcessing}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Compressed Image</span>
              </button>
            </div>
          </div>

          {/* Preview Right Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Interactive Comparison
                </span>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setViewMode("split")}
                    className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                      viewMode === "split" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    <Split className="w-3.5 h-3.5" /> Split Slider
                  </button>
                  <button
                    onClick={() => setViewMode("side")}
                    className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                      viewMode === "side" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" /> Side-by-Side
                  </button>
                </div>
              </div>

              {compressedDataUrl && originalDataUrl ? (
                viewMode === "split" ? (
                  <CompareSlider
                    beforeUrl={originalDataUrl}
                    afterUrl={compressedDataUrl}
                    beforeLabel={`Original (${formatBytes(originalSize)})`}
                    afterLabel={`Compressed (${formatBytes(compressedSize)})`}
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-medium text-slate-600">
                        <span>Original</span>
                        <span className="font-mono font-bold text-slate-800">
                          {formatBytes(originalSize)}
                        </span>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-900 p-2 flex items-center justify-center min-h-[220px]">
                        <img
                          src={originalDataUrl}
                          alt="Original"
                          className="max-h-[260px] object-contain rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-medium text-slate-600">
                        <span>Compressed</span>
                        <span className="font-mono font-bold text-emerald-600">
                          {formatBytes(compressedSize)} (-{savedPercent}%)
                        </span>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-900 p-2 flex items-center justify-center min-h-[220px]">
                        <img
                          src={compressedDataUrl}
                          alt="Compressed"
                          className="max-h-[260px] object-contain rounded-lg"
                        />
                      </div>
                    </div>
                  </div>
                )
              ) : (
                <div className="h-64 flex items-center justify-center text-slate-400 text-sm">
                  Compressing image...
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
