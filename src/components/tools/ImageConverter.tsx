import React, { useState } from "react";
import {
  RefreshCw,
  Download,
  FileArchive,
  Trash2,
  Plus,
  CheckCircle2,
  Info,
  Sparkles,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import {
  loadImage,
  readFileAsDataURL,
  downloadFile,
  downloadZip,
  formatBytes,
} from "../../utils/imageUtils";

type TargetFormat = "image/jpeg" | "image/png" | "image/webp" | "image/bmp" | "image/x-icon";

interface ImageItem {
  id: string;
  name: string;
  originalSize: number;
  dataUrl: string;
  imgElement?: HTMLImageElement;
  convertedDataUrl?: string;
  convertedSize?: number;
  status: "idle" | "converting" | "ready" | "error";
}

export const ImageConverter: React.FC = () => {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [targetFormat, setTargetFormat] = useState<TargetFormat>("image/webp");
  const [quality, setQuality] = useState<number>(90);
  const [transparentBgColor, setTransparentBgColor] = useState<string>("#FFFFFF");
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const handleFiles = async (files: File[]) => {
    const newItems: ImageItem[] = [];
    for (const file of files) {
      const dataUrl = await readFileAsDataURL(file);
      const img = await loadImage(dataUrl);
      newItems.push({
        id: Math.random().toString(36).substring(2, 9),
        name: file.name.replace(/\.[^/.]+$/, ""),
        originalSize: file.size,
        dataUrl,
        imgElement: img,
        status: "idle",
      });
    }
    setImages((prev) => [...prev, ...newItems]);
  };

  const handleSample = async (url: string, name: string) => {
    const dataUrl = url;
    const img = await loadImage(dataUrl);
    setImages((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substring(2, 9),
        name: name.replace(/\.[^/.]+$/, ""),
        originalSize: 520 * 1024,
        dataUrl,
        imgElement: img,
        status: "idle",
      },
    ]);
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((i) => i.id !== id));
  };

  const convertSingle = async (item: ImageItem): Promise<ImageItem> => {
    if (!item.imgElement) {
      const img = await loadImage(item.dataUrl);
      item.imgElement = img;
    }

    const canvas = document.createElement("canvas");
    canvas.width = item.imgElement.width;
    canvas.height = item.imgElement.height;
    const ctx = canvas.getContext("2d")!;

    // If target format doesn't support transparency (like JPEG or BMP), fill background
    if (targetFormat === "image/jpeg" || targetFormat === "image/bmp") {
      ctx.fillStyle = transparentBgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(item.imgElement, 0, 0);

    let mimeType = targetFormat;
    let outUrl = "";

    if (targetFormat === "image/x-icon") {
      // For ICO, resize to standard 64x64 or 256x256 icon
      const iconCanvas = document.createElement("canvas");
      iconCanvas.width = 64;
      iconCanvas.height = 64;
      const iconCtx = iconCanvas.getContext("2d")!;
      iconCtx.drawImage(item.imgElement, 0, 0, 64, 64);
      outUrl = iconCanvas.toDataURL("image/png");
    } else {
      outUrl = canvas.toDataURL(mimeType, quality / 100);
    }

    const sizeBytes = Math.round((outUrl.length * 3) / 4);

    return {
      ...item,
      convertedDataUrl: outUrl,
      convertedSize: sizeBytes,
      status: "ready",
    };
  };

  const convertAll = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);

    const updated: ImageItem[] = [];
    for (const item of images) {
      const result = await convertSingle(item);
      updated.push(result);
    }
    setImages(updated);
    setIsProcessing(false);
  };

  const getExtension = (fmt: TargetFormat) => {
    switch (fmt) {
      case "image/png": return "png";
      case "image/webp": return "webp";
      case "image/bmp": return "bmp";
      case "image/x-icon": return "ico";
      default: return "jpg";
    }
  };

  const handleDownloadAllZip = async () => {
    const readyImages = images.filter((i) => i.convertedDataUrl);
    if (readyImages.length === 0) return;

    const ext = getExtension(targetFormat);
    const filesToZip = readyImages.map((img) => ({
      name: `${img.name}.${ext}`,
      dataUrl: img.convertedDataUrl!,
    }));

    await downloadZip(filesToZip, `converted_images_${ext}.zip`);
  };

  return (
    <div className="space-y-6">
      {images.length === 0 ? (
        <DropZone
          multiple={true}
          title="Upload image(s) to convert format"
          subtitle="Batch convert JPG, PNG, WEBP, BMP, and ICO icons with custom quality"
          sampleCategory="portrait"
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-blue-600" /> Conversion Target
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {images.length} {images.length === 1 ? "Image" : "Images"}
                </span>
              </div>

              {/* Format Selection Grid */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Convert to Format</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "image/webp", label: "WEBP", desc: "Modern & Smallest" },
                    { id: "image/png", label: "PNG", desc: "Lossless Transparency" },
                    { id: "image/jpeg", label: "JPG / JPEG", desc: "Universal standard" },
                    { id: "image/x-icon", label: "ICO (Favicon)", desc: "App & Web Icon" },
                    { id: "image/bmp", label: "BMP", desc: "Uncompressed Bitmap" },
                  ].map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setTargetFormat(fmt.id as TargetFormat)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        targetFormat === fmt.id
                          ? "border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20 text-blue-900"
                          : "border-slate-200 hover:border-slate-300 bg-slate-50/50 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold">{fmt.label}</span>
                        {targetFormat === fmt.id && (
                          <CheckCircle2 className="w-4 h-4 text-blue-600" />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 block mt-0.5">{fmt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quality Slider for lossy formats */}
              {targetFormat !== "image/png" && targetFormat !== "image/bmp" && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-700">Encoding Quality</label>
                    <span className="text-xs font-bold text-blue-600 font-mono">{quality}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    value={quality}
                    onChange={(e) => setQuality(parseInt(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              )}

              {/* Transparency Fill Color (for JPEG / BMP) */}
              {(targetFormat === "image/jpeg" || targetFormat === "image/bmp") && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className="text-xs font-semibold text-slate-700">
                    Transparency Fill Color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={transparentBgColor}
                      onChange={(e) => setTransparentBgColor(e.target.value)}
                      className="w-10 h-10 rounded-lg border border-slate-300 cursor-pointer p-0.5"
                    />
                    <div className="flex gap-1.5">
                      {["#FFFFFF", "#000000", "#F3F4F6", "#E5E7EB"].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setTransparentBgColor(c)}
                          className="w-7 h-7 rounded-lg border border-slate-300 cursor-pointer shadow-xs"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Convert All Action Button */}
              <div className="pt-2 space-y-2">
                <button
                  onClick={convertAll}
                  disabled={isProcessing}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isProcessing ? "animate-spin" : ""}`} />
                  <span>{isProcessing ? "Converting..." : "Convert All Images"}</span>
                </button>

                {images.some((i) => i.convertedDataUrl) && (
                  <button
                    onClick={handleDownloadAllZip}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-black text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <FileArchive className="w-4 h-4" />
                    <span>Download All as ZIP</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Queue & Preview Right Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Conversion Queue ({images.length})
                </span>
                <button
                  onClick={() => setImages([])}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                >
                  Clear Queue
                </button>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {images.map((item) => {
                  const ext = getExtension(targetFormat);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.dataUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                            <span>{formatBytes(item.originalSize)}</span>
                            {item.convertedSize && (
                              <>
                                <span>→</span>
                                <span className="font-semibold text-emerald-600 font-mono">
                                  {formatBytes(item.convertedSize)} (.{ext})
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.convertedDataUrl ? (
                          <button
                            onClick={() =>
                              downloadFile(item.convertedDataUrl!, `${item.name}.${ext}`)
                            }
                            className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                            <span className="hidden sm:inline">Download</span>
                          </button>
                        ) : (
                          <button
                            onClick={async () => {
                              const updated = await convertSingle(item);
                              setImages((prev) =>
                                prev.map((i) => (i.id === item.id ? updated : i))
                              );
                            }}
                            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 font-semibold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Convert</span>
                          </button>
                        )}

                        <button
                          onClick={() => removeImage(item.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
