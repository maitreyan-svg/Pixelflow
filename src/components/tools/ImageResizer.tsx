import React, { useState, useEffect, useRef } from "react";
import {
  Maximize2,
  Lock,
  Unlock,
  Download,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Sliders,
  Check,
  Layers,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import {
  loadImage,
  readFileAsDataURL,
  downloadFile,
  formatBytes,
} from "../../utils/imageUtils";

interface PresetSize {
  label: string;
  category: string;
  w: number;
  h: number;
}

const PRESETS: PresetSize[] = [
  { label: "Instagram Square (1080x1080)", category: "Social", w: 1080, h: 1080 },
  { label: "Instagram Story / Reel (1080x1920)", category: "Social", w: 1080, h: 1920 },
  { label: "YouTube Thumbnail (1280x720)", category: "Social", w: 1280, h: 720 },
  { label: "Twitter / X Header (1500x500)", category: "Social", w: 1500, h: 500 },
  { label: "Facebook Cover (820x312)", category: "Social", w: 820, h: 312 },
  { label: "Full HD 1080p (1920x1080)", category: "Display", w: 1920, h: 1080 },
  { label: "4K UHD (3840x2160)", category: "Display", w: 3840, h: 2160 },
  { label: "App Icon (512x512)", category: "Icons", w: 512, h: 512 },
  { label: "Favicon (64x64)", category: "Icons", w: 64, h: 64 },
];

export const ImageResizer: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [originalDataUrl, setOriginalDataUrl] = useState<string>("");
  const [filename, setFilename] = useState<string>("image");
  const [fileSize, setFileSize] = useState<number>(0);

  // Resize Settings
  const [mode, setMode] = useState<"pixels" | "percentage" | "units">("pixels");
  const [width, setWidth] = useState<number>(1200);
  const [height, setHeight] = useState<number>(800);
  const [percentage, setPercentage] = useState<number>(100);
  const [lockAspectRatio, setLockAspectRatio] = useState<boolean>(true);
  const [aspectRatio, setAspectRatio] = useState<number>(1.5);
  const [unit, setUnit] = useState<"in" | "cm" | "mm">("in");
  const [dpi, setDpi] = useState<number>(300);
  const [unitWidth, setUnitWidth] = useState<number>(4);
  const [unitHeight, setUnitHeight] = useState<number>(6);

  // Quality & Format
  const [format, setFormat] = useState<"image/jpeg" | "image/png" | "image/webp">("image/jpeg");
  const [quality, setQuality] = useState<number>(90);
  const [fillMode, setFillMode] = useState<"stretch" | "fit" | "fill">("fit");
  const [padColor, setPadColor] = useState<string>("#FFFFFF");

  // Output
  const [resizedDataUrl, setResizedDataUrl] = useState<string>("");
  const [resizedSize, setResizedSize] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setFilename(file.name.replace(/\.[^/.]+$/, ""));
    setFileSize(file.size);
    const dataUrl = await readFileAsDataURL(file);
    setOriginalDataUrl(dataUrl);
    const img = await loadImage(dataUrl);
    setOriginalImage(img);
    setWidth(img.width);
    setHeight(img.height);
    setAspectRatio(img.width / img.height);
    setPercentage(100);
  };

  const handleSample = async (url: string, name: string) => {
    setFilename(name.replace(/\.[^/.]+$/, ""));
    setFileSize(450 * 1024);
    setOriginalDataUrl(url);
    const img = await loadImage(url);
    setOriginalImage(img);
    setWidth(img.width);
    setHeight(img.height);
    setAspectRatio(img.width / img.height);
    setPercentage(100);
  };

  // Adjust dimensions
  const handleWidthChange = (val: number) => {
    setWidth(val);
    if (lockAspectRatio && val > 0 && aspectRatio > 0) {
      setHeight(Math.round(val / aspectRatio));
    }
  };

  const handleHeightChange = (val: number) => {
    setHeight(val);
    if (lockAspectRatio && val > 0 && aspectRatio > 0) {
      setWidth(Math.round(val * aspectRatio));
    }
  };

  const handlePercentageChange = (pct: number) => {
    setPercentage(pct);
    if (originalImage) {
      setWidth(Math.round((originalImage.width * pct) / 100));
      setHeight(Math.round((originalImage.height * pct) / 100));
    }
  };

  const applyPreset = (preset: PresetSize) => {
    setWidth(preset.w);
    setHeight(preset.h);
    setLockAspectRatio(false);
  };

  // Re-render resized canvas whenever settings change
  useEffect(() => {
    if (!originalImage || width <= 0 || height <= 0) return;

    setIsProcessing(true);
    const timer = setTimeout(() => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      if (fillMode === "fit") {
        ctx.fillStyle = padColor;
        ctx.fillRect(0, 0, width, height);

        const imgAspect = originalImage.width / originalImage.height;
        const targetAspect = width / height;
        let drawW = width;
        let drawH = height;
        let dx = 0;
        let dy = 0;

        if (imgAspect > targetAspect) {
          drawH = width / imgAspect;
          dy = (height - drawH) / 2;
        } else {
          drawW = height * imgAspect;
          dx = (width - drawW) / 2;
        }
        ctx.drawImage(originalImage, dx, dy, drawW, drawH);
      } else if (fillMode === "fill") {
        // Crop-to-fill
        const imgAspect = originalImage.width / originalImage.height;
        const targetAspect = width / height;
        let sx = 0, sy = 0, sw = originalImage.width, sh = originalImage.height;
        if (imgAspect > targetAspect) {
          sw = originalImage.height * targetAspect;
          sx = (originalImage.width - sw) / 2;
        } else {
          sh = originalImage.width / targetAspect;
          sy = (originalImage.height - sh) / 2;
        }
        ctx.drawImage(originalImage, sx, sy, sw, sh, 0, 0, width, height);
      } else {
        // Stretch
        ctx.drawImage(originalImage, 0, 0, width, height);
      }

      const outUrl = canvas.toDataURL(format, quality / 100);
      setResizedDataUrl(outUrl);
      setResizedSize(Math.round((outUrl.length * 3) / 4));
      setIsProcessing(false);
    }, 80);

    return () => clearTimeout(timer);
  }, [originalImage, width, height, format, quality, fillMode, padColor]);

  const handleDownload = () => {
    if (!resizedDataUrl) return;
    const ext = format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
    downloadFile(resizedDataUrl, `${filename}_resized_${width}x${height}.${ext}`);
  };

  return (
    <div className="space-y-6">
      {/* Upload Zone */}
      {!originalImage ? (
        <DropZone
          title="Upload image to resize"
          subtitle="Support custom pixel dimensions, %, social presets, and DPI physical units"
          sampleCategory="scenery"
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Left Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-indigo-600" /> Resize Settings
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
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setMode("pixels")}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === "pixels"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Pixels (px)
                </button>
                <button
                  onClick={() => setMode("percentage")}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === "percentage"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Percentage (%)
                </button>
                <button
                  onClick={() => setMode("units")}
                  className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    mode === "units"
                      ? "bg-white text-indigo-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Physical / DPI
                </button>
              </div>

              {/* Dimension Inputs */}
              {mode === "pixels" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-medium text-slate-600">Width (px)</label>
                      <input
                        type="number"
                        min="1"
                        max="10000"
                        value={width}
                        onChange={(e) => handleWidthChange(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono font-medium"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setLockAspectRatio(!lockAspectRatio)}
                      title={lockAspectRatio ? "Aspect Ratio Locked" : "Aspect Ratio Unlocked"}
                      className={`mt-5 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        lockAspectRatio
                          ? "bg-indigo-50 border-indigo-200 text-indigo-600"
                          : "bg-slate-50 border-slate-200 text-slate-400"
                      }`}
                    >
                      {lockAspectRatio ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                    </button>

                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-medium text-slate-600">Height (px)</label>
                      <input
                        type="number"
                        min="1"
                        max="10000"
                        value={height}
                        onChange={(e) => handleHeightChange(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono font-medium"
                      />
                    </div>
                  </div>

                  {/* Preset quick buttons */}
                  <div className="space-y-1.5 pt-2">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Popular Presets
                    </label>
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1 border border-slate-100 rounded-xl bg-slate-50/50">
                      {PRESETS.map((pr) => (
                        <button
                          key={pr.label}
                          type="button"
                          onClick={() => applyPreset(pr)}
                          className="px-2.5 py-1 text-xs bg-white hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200 rounded-lg text-slate-700 font-medium transition-colors cursor-pointer"
                        >
                          {pr.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {mode === "percentage" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">Scale Factor</label>
                    <span className="text-sm font-bold text-indigo-600 font-mono">{percentage}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="300"
                    step="5"
                    value={percentage}
                    onChange={(e) => handlePercentageChange(parseInt(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                  <div className="flex justify-between gap-1">
                    {[25, 50, 75, 100, 150, 200].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handlePercentageChange(p)}
                        className={`px-2.5 py-1 text-xs rounded-lg font-medium border transition-colors cursor-pointer ${
                          percentage === p
                            ? "bg-indigo-600 text-white border-indigo-600"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        {p}%
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500">
                    Result: <span className="font-semibold text-slate-700 font-mono">{width} x {height} px</span>
                  </p>
                </div>
              )}

              {mode === "units" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-medium text-slate-600">Unit</label>
                      <select
                        value={unit}
                        onChange={(e) => setUnit(e.target.value as any)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
                      >
                        <option value="in">Inches (in)</option>
                        <option value="cm">Centimeters (cm)</option>
                        <option value="mm">Millimeters (mm)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600">Print DPI</label>
                      <select
                        value={dpi}
                        onChange={(e) => {
                          const newDpi = parseInt(e.target.value);
                          setDpi(newDpi);
                          const mult = unit === "in" ? newDpi : unit === "cm" ? newDpi / 2.54 : newDpi / 25.4;
                          setWidth(Math.round(unitWidth * mult));
                          setHeight(Math.round(unitHeight * mult));
                        }}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
                      >
                        <option value="72">72 DPI (Web)</option>
                        <option value="150">150 DPI (Standard)</option>
                        <option value="300">300 DPI (High Res Print)</option>
                        <option value="600">600 DPI (Ultra Sharp)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-medium text-slate-600">Width ({unit})</label>
                      <input
                        type="number"
                        step="0.1"
                        value={unitWidth}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setUnitWidth(val);
                          const mult = unit === "in" ? dpi : unit === "cm" ? dpi / 2.54 : dpi / 25.4;
                          setWidth(Math.round(val * mult));
                        }}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600">Height ({unit})</label>
                      <input
                        type="number"
                        step="0.1"
                        value={unitHeight}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setUnitHeight(val);
                          const mult = unit === "in" ? dpi : unit === "cm" ? dpi / 2.54 : dpi / 25.4;
                          setHeight(Math.round(val * mult));
                        }}
                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Scaling Fit / Fill / Stretch */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-600">Canvas Fit Mode</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setFillMode("fit")}
                    className={`py-1 text-xs font-medium rounded-lg cursor-pointer ${
                      fillMode === "fit" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    Fit & Pad
                  </button>
                  <button
                    onClick={() => setFillMode("fill")}
                    className={`py-1 text-xs font-medium rounded-lg cursor-pointer ${
                      fillMode === "fill" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    Crop to Fill
                  </button>
                  <button
                    onClick={() => setFillMode("stretch")}
                    className={`py-1 text-xs font-medium rounded-lg cursor-pointer ${
                      fillMode === "stretch" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500"
                    }`}
                  >
                    Stretch
                  </button>
                </div>
              </div>

              {/* Format & Quality */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="text-xs font-medium text-slate-600">Format</label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
                  >
                    <option value="image/jpeg">JPG / JPEG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WEBP</option>
                  </select>
                </div>
                <div>
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-medium text-slate-600">Quality</label>
                    <span className="text-xs font-bold text-slate-700">{quality}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    value={quality}
                    disabled={format === "image/png"}
                    onChange={(e) => setQuality(parseInt(e.target.value))}
                    className="w-full mt-2 accent-indigo-600 cursor-pointer disabled:opacity-40"
                  />
                </div>
              </div>

              {/* Download CTA */}
              <button
                onClick={handleDownload}
                disabled={!resizedDataUrl || isProcessing}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Resized Image</span>
              </button>
            </div>
          </div>

          {/* Preview Right Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Live Preview & Metadata
                  </span>
                  <div className="flex items-center gap-3 text-xs text-slate-600 mt-0.5">
                    <span>
                      Original:{" "}
                      <strong className="text-slate-800 font-mono">
                        {originalImage.width} x {originalImage.height}
                      </strong>{" "}
                      ({formatBytes(fileSize)})
                    </span>
                    <span>→</span>
                    <span>
                      Resized:{" "}
                      <strong className="text-indigo-600 font-mono">
                        {width} x {height}
                      </strong>{" "}
                      ({formatBytes(resizedSize)})
                    </span>
                  </div>
                </div>
              </div>

              {/* Image Preview Box with Checkerboard */}
              <div
                className="relative min-h-[380px] max-h-[520px] rounded-xl border border-slate-200/80 bg-slate-950 flex items-center justify-center p-4 overflow-hidden"
                style={{
                  backgroundImage:
                    "linear-gradient(45deg, #1e293b 25%, transparent 25%), linear-gradient(-45deg, #1e293b 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1e293b 75%), linear-gradient(-45deg, transparent 75%, #1e293b 75%)",
                  backgroundSize: "20px 20px",
                  backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                }}
              >
                {resizedDataUrl ? (
                  <img
                    src={resizedDataUrl}
                    alt="Resized Preview"
                    className="max-h-[440px] max-w-full object-contain rounded-lg shadow-2xl transition-all"
                  />
                ) : (
                  <div className="text-white text-xs">Rendering preview...</div>
                )}

                {/* Dimension overlay badge */}
                <div className="absolute bottom-3 right-3 bg-slate-900/85 backdrop-blur-md text-white text-xs font-mono px-3 py-1.5 rounded-lg border border-white/15">
                  {width} × {height} px
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
