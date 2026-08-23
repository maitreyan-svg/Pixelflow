import React, { useState, useEffect, useRef } from "react";
import {
  Scissors,
  Download,
  Sliders,
  Sparkles,
  Split,
  Eye,
  Eraser,
  Paintbrush,
  RotateCcw,
  Layers,
  CheckCircle2,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import { CompareSlider } from "../common/CompareSlider";
import {
  loadImage,
  readFileAsDataURL,
  removeBackgroundClientSide,
  downloadFile,
} from "../../utils/imageUtils";

export const BackgroundRemover: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [originalDataUrl, setOriginalDataUrl] = useState<string>("");
  const [filename, setFilename] = useState<string>("removed_bg");

  // Segmentation settings
  const [tolerance, setTolerance] = useState<number>(32);
  const [feather, setFeather] = useState<number>(3);
  const [selectedKeyColor, setSelectedKeyColor] = useState<{ r: number; g: number; b: number } | null>(null);

  // Touch-up Brush Tool
  const [brushMode, setBrushMode] = useState<"none" | "erase" | "restore">("none");
  const [brushRadius, setBrushRadius] = useState<number>(20);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);

  // Comparison View
  const [viewMode, setViewMode] = useState<"transparent" | "split">("transparent");

  // Output
  const [removedDataUrl, setRemovedDataUrl] = useState<string>("");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [aiAnalyzing, setAiAnalyzing] = useState<boolean>(false);
  const [aiSuggestions, setAiSuggestions] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workingCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setFilename(file.name.replace(/\.[^/.]+$/, ""));
    const dataUrl = await readFileAsDataURL(file);
    setOriginalDataUrl(dataUrl);
    const img = await loadImage(dataUrl);
    setOriginalImage(img);
    setSelectedKeyColor(null);
  };

  const handleSample = async (url: string, name: string) => {
    setFilename(name.replace(/\.[^/.]+$/, ""));
    setOriginalDataUrl(url);
    const img = await loadImage(url);
    setOriginalImage(img);
    setSelectedKeyColor(null);
  };

  // AI-Assisted Segment Analysis
  const runAiAnalysis = async () => {
    if (!originalDataUrl) return;
    setAiAnalyzing(true);
    try {
      const res = await fetch("/api/ai-segment-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: originalDataUrl }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAiSuggestions(
          `Detected ${data.data.subjectType || "subject"} with ${data.data.backgroundType || "standard"} background. Recommended matting: ${data.data.suggestedMattingMode || "general"}.`
        );
        if (data.data.backgroundType === "studio") {
          setTolerance(28);
        } else if (data.data.backgroundType === "cluttered") {
          setTolerance(42);
        }
      }
    } catch (err) {
      console.warn("AI analysis note:", err);
    } finally {
      setAiAnalyzing(false);
    }
  };

  // Process background removal
  useEffect(() => {
    if (!originalImage) return;

    setIsProcessing(true);
    const timer = setTimeout(() => {
      const canvas = document.createElement("canvas");
      canvas.width = originalImage.width;
      canvas.height = originalImage.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(originalImage, 0, 0);

      removeBackgroundClientSide(canvas, {
        tolerance,
        feather,
        sampleCorners: selectedKeyColor === null,
        keyColor: selectedKeyColor || undefined,
      });

      workingCanvasRef.current = canvas;
      const outUrl = canvas.toDataURL("image/png");
      setRemovedDataUrl(outUrl);
      setIsProcessing(false);
    }, 100);

    return () => clearTimeout(timer);
  }, [originalImage, tolerance, feather, selectedKeyColor]);

  // Touch up brush handlers
  const handleCanvasPointerDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (brushMode === "none" || !workingCanvasRef.current) return;
    setIsDrawing(true);
    applyBrush(e);
  };

  const handleCanvasPointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || brushMode === "none") return;
    applyBrush(e);
  };

  const handleCanvasPointerUp = () => {
    setIsDrawing(false);
    if (workingCanvasRef.current) {
      setRemovedDataUrl(workingCanvasRef.current.toDataURL("image/png"));
    }
  };

  const applyBrush = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = workingCanvasRef.current;
    if (!canvas || !originalImage) return;
    const ctx = canvas.getContext("2d")!;
    const rect = e.currentTarget.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    if (brushMode === "erase") {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, brushRadius * scaleX, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (brushMode === "restore") {
      // Restore from original image
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, brushRadius * scaleX, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(originalImage, 0, 0);
      ctx.restore();
    }

    // Refresh view
    const displayCtx = canvasRef.current?.getContext("2d");
    if (displayCtx && canvasRef.current) {
      displayCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      displayCtx.drawImage(canvas, 0, 0);
    }
  };

  const handleDownload = () => {
    if (!removedDataUrl) return;
    downloadFile(removedDataUrl, `${filename}_transparent_bg.png`);
  };

  return (
    <div className="space-y-6">
      {!originalImage ? (
        <DropZone
          title="Upload image to remove background"
          subtitle="Isolate subjects, transparent PNG export, tolerance controls, and touch-up eraser"
          sampleCategory="portrait"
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
                  <Scissors className="w-4 h-4 text-blue-600" /> Background Cutout
                </h3>
                <button
                  onClick={() => {
                    setOriginalImage(null);
                    setOriginalDataUrl("");
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  Change Image
                </button>
              </div>

              {/* AI Auto Tune Button */}
              <button
                type="button"
                onClick={runAiAnalysis}
                disabled={aiAnalyzing}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold shadow-xs hover:from-blue-700 hover:to-indigo-700 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className={`w-3.5 h-3.5 ${aiAnalyzing ? "animate-spin" : ""}`} />
                <span>{aiAnalyzing ? "Analyzing Subject with AI..." : "AI Auto-Detect & Enhance Edge"}</span>
              </button>

              {aiSuggestions && (
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800 leading-relaxed">
                  {aiSuggestions}
                </div>
              )}

              {/* Tolerance & Feather Sliders */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-700">Tolerance Sensitivity</label>
                    <span className="text-xs font-mono font-bold text-blue-600">{tolerance}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="90"
                    value={tolerance}
                    onChange={(e) => setTolerance(parseInt(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Keep more foreground</span>
                    <span>Aggressive remove</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-700">Edge Softness / Feather</label>
                    <span className="text-xs font-mono font-bold text-blue-600">{feather} px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={feather}
                    onChange={(e) => setFeather(parseInt(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Touch-up Brush Tools */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-700">Manual Touch-Up Brush</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setBrushMode("none")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      brushMode === "none" ? "bg-white text-slate-800 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    View Only
                  </button>
                  <button
                    onClick={() => setBrushMode("erase")}
                    className={`flex items-center justify-center gap-1 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      brushMode === "erase" ? "bg-rose-600 text-white shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    <Eraser className="w-3 h-3" /> Erase
                  </button>
                  <button
                    onClick={() => setBrushMode("restore")}
                    className={`flex items-center justify-center gap-1 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      brushMode === "restore" ? "bg-emerald-600 text-white shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    <Paintbrush className="w-3 h-3" /> Restore
                  </button>
                </div>

                {brushMode !== "none" && (
                  <div className="space-y-1 pt-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-medium text-slate-500">Brush Size</span>
                      <span className="text-[11px] font-mono text-slate-700">{brushRadius}px</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="80"
                      value={brushRadius}
                      onChange={(e) => setBrushRadius(parseInt(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                    <p className="text-[10px] text-slate-500 italic">
                      Click and paint directly on the preview to {brushMode} pixels.
                    </p>
                  </div>
                )}
              </div>

              {/* Download CTA */}
              <button
                onClick={handleDownload}
                disabled={!removedDataUrl || isProcessing}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Transparent PNG</span>
              </button>
            </div>
          </div>

          {/* Preview Right Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Cutout Result & Transparency
                </span>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setViewMode("transparent")}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                      viewMode === "transparent" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    Transparency View
                  </button>
                  <button
                    onClick={() => setViewMode("split")}
                    className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                      viewMode === "split" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600"
                    }`}
                  >
                    <Split className="w-3.5 h-3.5" /> Split Compare
                  </button>
                </div>
              </div>

              {viewMode === "split" && originalDataUrl && removedDataUrl ? (
                <CompareSlider
                  beforeUrl={originalDataUrl}
                  afterUrl={removedDataUrl}
                  beforeLabel="Original Image"
                  afterLabel="Transparent Background"
                />
              ) : (
                /* Checkerboard Preview Canvas */
                <div
                  className="relative min-h-[380px] max-h-[520px] rounded-2xl border border-slate-300 flex items-center justify-center p-4 overflow-hidden"
                  style={{
                    backgroundImage:
                      "linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)",
                    backgroundSize: "24px 24px",
                    backgroundPosition: "0 0, 0 12px, 12px -12px, -12px 0px",
                    backgroundColor: "#f8fafc",
                  }}
                >
                  {removedDataUrl ? (
                    <img
                      src={removedDataUrl}
                      alt="Cutout Preview"
                      onMouseDown={brushMode !== "none" ? (e) => handleCanvasPointerDown(e as any) : undefined}
                      className="max-h-[460px] max-w-full object-contain rounded-lg shadow-xl select-none"
                    />
                  ) : (
                    <div className="text-slate-400 text-xs">Removing background...</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
