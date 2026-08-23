import React, { useState, useEffect, useRef } from "react";
import {
  Crop,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  ZoomIn,
  ZoomOut,
  Download,
  Sliders,
  Check,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import {
  loadImage,
  readFileAsDataURL,
  downloadFile,
} from "../../utils/imageUtils";

interface CropPreset {
  label: string;
  ratio: number | null; // null = freeform
}

const CROP_PRESETS: CropPreset[] = [
  { label: "Freeform", ratio: null },
  { label: "1:1 Square", ratio: 1 },
  { label: "4:3 Standard", ratio: 4 / 3 },
  { label: "16:9 Widescreen", ratio: 16 / 9 },
  { label: "9:16 Story / Reel", ratio: 9 / 16 },
  { label: "3:2 Classic", ratio: 3 / 2 },
  { label: "2:3 Portrait", ratio: 2 / 3 },
  { label: "5:4 Print", ratio: 5 / 4 },
];

export const ImageCropper: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [originalDataUrl, setOriginalDataUrl] = useState<string>("");
  const [filename, setFilename] = useState<string>("cropped_image");

  // Transform states
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [selectedRatio, setSelectedRatio] = useState<number | null>(null);

  // Crop rectangle state (in percentage of display canvas: 0-100)
  const [cropBox, setCropBox] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 10,
    y: 10,
    w: 80,
    h: 80,
  });

  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragAction, setDragAction] = useState<"move" | "nw" | "ne" | "sw" | "se" | null>(null);
  const [dragStart, setDragStart] = useState<{ mouseX: number; mouseY: number; box: any }>({
    mouseX: 0,
    mouseY: 0,
    box: null,
  });

  const [croppedDataUrl, setCroppedDataUrl] = useState<string>("");
  const [croppedDimensions, setCroppedDimensions] = useState<{ w: number; h: number }>({
    w: 0,
    h: 0,
  });

  const previewContainerRef = useRef<HTMLDivElement>(null);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setFilename(file.name.replace(/\.[^/.]+$/, ""));
    const dataUrl = await readFileAsDataURL(file);
    setOriginalDataUrl(dataUrl);
    const img = await loadImage(dataUrl);
    setOriginalImage(img);
    resetTransform();
  };

  const handleSample = async (url: string, name: string) => {
    setFilename(name.replace(/\.[^/.]+$/, ""));
    setOriginalDataUrl(url);
    const img = await loadImage(url);
    setOriginalImage(img);
    resetTransform();
  };

  const resetTransform = () => {
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setZoom(1);
    setSelectedRatio(null);
    setCropBox({ x: 10, y: 10, w: 80, h: 80 });
  };

  const applyRatio = (ratio: number | null) => {
    setSelectedRatio(ratio);
    if (!ratio) return;

    // Adjust cropbox dimensions to match ratio
    let newW = cropBox.w;
    let newH = newW / ratio;

    if (newH > 90) {
      newH = 80;
      newW = newH * ratio;
    }

    const newX = Math.max(0, Math.min(100 - newW, 50 - newW / 2));
    const newY = Math.max(0, Math.min(100 - newH, 50 - newH / 2));

    setCropBox({ x: newX, y: newY, w: newW, h: newH });
  };

  // Dragging cropbox or resizing
  const handlePointerDown = (
    e: React.MouseEvent | React.TouchEvent,
    action: "move" | "nw" | "ne" | "sw" | "se"
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    setIsDragging(true);
    setDragAction(action);
    setDragStart({
      mouseX: clientX,
      mouseY: clientY,
      box: { ...cropBox },
    });
  };

  const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDragging || !previewContainerRef.current) return;
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    const rect = previewContainerRef.current.getBoundingClientRect();
    const deltaX = ((clientX - dragStart.mouseX) / rect.width) * 100;
    const deltaY = ((clientY - dragStart.mouseY) / rect.height) * 100;

    let { x, y, w, h } = dragStart.box;

    if (dragAction === "move") {
      x = Math.max(0, Math.min(100 - w, x + deltaX));
      y = Math.max(0, Math.min(100 - h, y + deltaY));
    } else if (dragAction === "se") {
      w = Math.max(10, Math.min(100 - x, w + deltaX));
      h = selectedRatio ? w / selectedRatio : Math.max(10, Math.min(100 - y, h + deltaY));
    } else if (dragAction === "sw") {
      const right = x + w;
      x = Math.max(0, Math.min(right - 10, x + deltaX));
      w = right - x;
      h = selectedRatio ? w / selectedRatio : Math.max(10, Math.min(100 - y, h + deltaY));
    } else if (dragAction === "ne") {
      const bottom = y + h;
      y = Math.max(0, Math.min(bottom - 10, y + deltaY));
      h = bottom - y;
      w = selectedRatio ? h * selectedRatio : Math.max(10, Math.min(100 - x, w + deltaX));
    } else if (dragAction === "nw") {
      const right = x + w;
      const bottom = y + h;
      x = Math.max(0, Math.min(right - 10, x + deltaX));
      w = right - x;
      y = Math.max(0, Math.min(bottom - 10, y + deltaY));
      h = bottom - y;
    }

    setCropBox({ x, y, w, h });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    setDragAction(null);
  };

  // Generate cropped output canvas
  useEffect(() => {
    if (!originalImage) return;

    const timer = setTimeout(() => {
      // 1. Create transform canvas for rotation, zoom, flips
      const transCanvas = document.createElement("canvas");
      const rad = (rotation * Math.PI) / 180;
      const sin = Math.abs(Math.sin(rad));
      const cos = Math.abs(Math.cos(rad));

      const origW = originalImage.width;
      const origH = originalImage.height;

      const rotW = Math.round(origW * cos + origH * sin);
      const rotH = Math.round(origW * sin + origH * cos);

      transCanvas.width = rotW;
      transCanvas.height = rotH;
      const tCtx = transCanvas.getContext("2d")!;

      tCtx.translate(rotW / 2, rotH / 2);
      tCtx.rotate(rad);
      tCtx.scale((flipH ? -1 : 1) * zoom, (flipV ? -1 : 1) * zoom);
      tCtx.drawImage(originalImage, -origW / 2, -origH / 2);

      // 2. Crop region
      const cropX = Math.round((cropBox.x / 100) * rotW);
      const cropY = Math.round((cropBox.y / 100) * rotH);
      const cropW = Math.max(1, Math.round((cropBox.w / 100) * rotW));
      const cropH = Math.max(1, Math.round((cropBox.h / 100) * rotH));

      const outCanvas = document.createElement("canvas");
      outCanvas.width = cropW;
      outCanvas.height = cropH;
      const oCtx = outCanvas.getContext("2d")!;

      oCtx.drawImage(transCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

      const outUrl = outCanvas.toDataURL("image/png");
      setCroppedDataUrl(outUrl);
      setCroppedDimensions({ w: cropW, h: cropH });
    }, 80);

    return () => clearTimeout(timer);
  }, [originalImage, rotation, flipH, flipV, zoom, cropBox]);

  const handleDownload = () => {
    if (!croppedDataUrl) return;
    downloadFile(croppedDataUrl, `${filename}_cropped.png`);
  };

  return (
    <div className="space-y-6">
      {!originalImage ? (
        <DropZone
          title="Upload image to crop & rotate"
          subtitle="Interactive crop area, locked aspect ratio presets, 360° rotation, and flip"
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
                  <Crop className="w-4 h-4 text-blue-600" /> Crop & Transform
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

              {/* Aspect Ratio Presets */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Aspect Ratio Preset</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {CROP_PRESETS.map((pr) => (
                    <button
                      key={pr.label}
                      type="button"
                      onClick={() => applyRatio(pr.ratio)}
                      className={`p-2 text-xs font-medium rounded-xl border text-center transition-all cursor-pointer ${
                        selectedRatio === pr.ratio
                          ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {pr.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rotation & Flip Controls */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Fine Rotation</label>
                  <span className="text-xs font-mono font-bold text-blue-600">{rotation}°</span>
                </div>
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={rotation}
                  onChange={(e) => setRotation(parseInt(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />

                <div className="grid grid-cols-4 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                    className="p-2 text-xs rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> -90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="p-2 text-xs rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" /> +90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipH(!flipH)}
                    className={`p-2 text-xs rounded-xl border flex items-center justify-center gap-1 cursor-pointer ${
                      flipH
                        ? "bg-blue-600 text-white border-blue-600"
                        : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" /> Flip H
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipV(!flipV)}
                    className={`p-2 text-xs rounded-xl border flex items-center justify-center gap-1 cursor-pointer ${
                      flipV
                        ? "bg-blue-600 text-white border-blue-600"
                        : "border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <FlipVertical className="w-3.5 h-3.5" /> Flip V
                  </button>
                </div>
              </div>

              {/* Zoom slider */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Zoom Scale</label>
                  <span className="text-xs font-mono font-bold text-slate-700">
                    {zoom.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3"
                  step="0.05"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              {/* Output Dimension Stats */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 flex items-center justify-between text-xs">
                <span className="text-slate-600">Cropped Resolution:</span>
                <span className="font-mono font-bold text-blue-700">
                  {croppedDimensions.w} × {croppedDimensions.h} px
                </span>
              </div>

              {/* Download CTA */}
              <button
                onClick={handleDownload}
                disabled={!croppedDataUrl}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Cropped Image</span>
              </button>
            </div>
          </div>

          {/* Interactive Crop Viewport Right Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Interactive Crop Stage (Drag box or corners to resize)
                </span>
                <button
                  onClick={resetTransform}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Reset
                </button>
              </div>

              <div
                ref={previewContainerRef}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onTouchMove={handlePointerMove}
                onTouchEnd={handlePointerUp}
                className="relative select-none w-full min-h-[420px] max-h-[560px] bg-slate-950 rounded-2xl flex items-center justify-center overflow-hidden border border-slate-800"
              >
                {/* Scaled & Rotated Base Image */}
                <div
                  className="relative transition-transform duration-75 flex items-center justify-center"
                  style={{
                    transform: `rotate(${rotation}deg) scale(${(flipH ? -1 : 1) * zoom}, ${(flipV ? -1 : 1) * zoom})`,
                  }}
                >
                  <img
                    src={originalDataUrl}
                    alt="Source"
                    className="max-h-[460px] max-w-[90%] object-contain pointer-events-none"
                  />
                </div>

                {/* Dark Mask Overlay */}
                <div className="absolute inset-0 bg-black/50 pointer-events-none" />

                {/* Crop Box Window */}
                <div
                  className="absolute border-2 border-white shadow-2xl cursor-move pointer-events-auto"
                  style={{
                    left: `${cropBox.x}%`,
                    top: `${cropBox.y}%`,
                    width: `${cropBox.w}%`,
                    height: `${cropBox.h}%`,
                    boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.55)",
                  }}
                  onMouseDown={(e) => handlePointerDown(e, "move")}
                  onTouchStart={(e) => handlePointerDown(e, "move")}
                >
                  {/* Rule of Thirds Grid Guidelines */}
                  <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
                    <div className="border-r border-b border-white/30" />
                    <div className="border-r border-b border-white/30" />
                    <div className="border-b border-white/30" />
                    <div className="border-r border-b border-white/30" />
                    <div className="border-r border-b border-white/30" />
                    <div className="border-b border-white/30" />
                    <div className="border-r border-white/30" />
                    <div className="border-r border-white/30" />
                    <div />
                  </div>

                  {/* Corner Handles */}
                  <div
                    onMouseDown={(e) => handlePointerDown(e, "nw")}
                    onTouchStart={(e) => handlePointerDown(e, "nw")}
                    className="absolute -top-2 -left-2 w-4 h-4 bg-white rounded-full border-2 border-blue-600 cursor-nwse-resize shadow-md"
                  />
                  <div
                    onMouseDown={(e) => handlePointerDown(e, "ne")}
                    onTouchStart={(e) => handlePointerDown(e, "ne")}
                    className="absolute -top-2 -right-2 w-4 h-4 bg-white rounded-full border-2 border-blue-600 cursor-nesw-resize shadow-md"
                  />
                  <div
                    onMouseDown={(e) => handlePointerDown(e, "sw")}
                    onTouchStart={(e) => handlePointerDown(e, "sw")}
                    className="absolute -bottom-2 -left-2 w-4 h-4 bg-white rounded-full border-2 border-blue-600 cursor-nesw-resize shadow-md"
                  />
                  <div
                    onMouseDown={(e) => handlePointerDown(e, "se")}
                    onTouchStart={(e) => handlePointerDown(e, "se")}
                    className="absolute -bottom-2 -right-2 w-4 h-4 bg-white rounded-full border-2 border-blue-600 cursor-nwse-resize shadow-md"
                  />

                  {/* Dimension Tooltip inside Crop Box */}
                  <div className="absolute bottom-2 left-2 bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-mono px-2 py-0.5 rounded border border-white/20 pointer-events-none">
                    {croppedDimensions.w} × {croppedDimensions.h} px
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
