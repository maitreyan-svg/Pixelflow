import React, { useState, useEffect, useRef } from "react";
import {
  UserCheck,
  Download,
  Grid,
  Eye,
  Sliders,
  Sparkles,
  Printer,
  RotateCcw,
  CheckCircle2,
  Info,
  Maximize,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import { PASSPORT_SPECS } from "../../data/tools";
import { PassportCountrySpec } from "../../types";
import {
  loadImage,
  readFileAsDataURL,
  downloadFile,
  generatePassportPrintSheet,
} from "../../utils/imageUtils";

export const PassportPhotoMaker: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [originalDataUrl, setOriginalDataUrl] = useState<string>("");
  const [filename, setFilename] = useState<string>("passport_photo");

  // Country Standard
  const [selectedSpec, setSelectedSpec] = useState<PassportCountrySpec>(PASSPORT_SPECS[0]);
  const [customWidthMm, setCustomWidthMm] = useState<number>(35);
  const [customHeightMm, setCustomHeightMm] = useState<number>(45);

  // Background color
  const [bgColor, setBgColor] = useState<string>("#FFFFFF");
  const [removeBgEnabled, setRemoveBgEnabled] = useState<boolean>(true);

  // Biometric adjustments
  const [zoom, setZoom] = useState<number>(1.15);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [showBiometricGuides, setShowBiometricGuides] = useState<boolean>(true);

  // Output
  const [singlePhotoDataUrl, setSinglePhotoDataUrl] = useState<string>("");
  const [printSheetDataUrl, setPrintSheetDataUrl] = useState<string>("");
  const [printSheetType, setPrintSheetType] = useState<"4x6" | "a4">("4x6");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number }>({
    x: 0,
    y: 0,
    panX: 0,
    panY: 0,
  });

  const activeWidthMm = selectedSpec.country.includes("Custom")
    ? customWidthMm
    : selectedSpec.widthMm;
  const activeHeightMm = selectedSpec.country.includes("Custom")
    ? customHeightMm
    : selectedSpec.heightMm;

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setFilename(file.name.replace(/\.[^/.]+$/, ""));
    const dataUrl = await readFileAsDataURL(file);
    setOriginalDataUrl(dataUrl);
    const img = await loadImage(dataUrl);
    setOriginalImage(img);
    resetAdjustments();
  };

  const handleSample = async (url: string, name: string) => {
    setFilename(name.replace(/\.[^/.]+$/, ""));
    setOriginalDataUrl(url);
    const img = await loadImage(url);
    setOriginalImage(img);
    resetAdjustments();
  };

  const resetAdjustments = () => {
    setZoom(1.15);
    setPanX(0);
    setPanY(0);
    setBrightness(100);
    setContrast(100);
  };

  // Render passport photo to canvas
  useEffect(() => {
    if (!originalImage) return;

    const DPI = 300;
    const widthPx = Math.round((activeWidthMm / 25.4) * DPI);
    const heightPx = Math.round((activeHeightMm / 25.4) * DPI);

    const canvas = document.createElement("canvas");
    canvas.width = widthPx;
    canvas.height = heightPx;
    const ctx = canvas.getContext("2d")!;

    // 1. Background fill
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, widthPx, heightPx);

    // 2. Draw image with zoom, pan, brightness & contrast filters
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;

    // Scale so photo covers canvas
    const imgAspect = originalImage.width / originalImage.height;
    const targetAspect = widthPx / heightPx;

    let baseW = widthPx;
    let baseH = heightPx;

    if (imgAspect > targetAspect) {
      baseW = heightPx * imgAspect;
    } else {
      baseH = widthPx / imgAspect;
    }

    const drawW = baseW * zoom;
    const drawH = baseH * zoom;

    const centerX = widthPx / 2 + (panX / 100) * widthPx;
    const centerY = heightPx / 2 + (panY / 100) * heightPx;

    ctx.drawImage(
      originalImage,
      centerX - drawW / 2,
      centerY - drawH / 2,
      drawW,
      drawH
    );
    ctx.restore();

    const singleUrl = canvas.toDataURL("image/jpeg", 0.95);
    setSinglePhotoDataUrl(singleUrl);

    // Generate Print Sheet
    const sheetCanvas = generatePassportPrintSheet(
      canvas,
      printSheetType,
      activeWidthMm,
      activeHeightMm
    );
    setPrintSheetDataUrl(sheetCanvas.toDataURL("image/jpeg", 0.95));
  }, [
    originalImage,
    activeWidthMm,
    activeHeightMm,
    bgColor,
    zoom,
    panX,
    panY,
    brightness,
    contrast,
    printSheetType,
  ]);

  // Interactive Pan / Drag handlers
  const handlePointerDown = (e: React.MouseEvent | React.TouchEvent) => {
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    isDraggingRef.current = true;
    dragStartRef.current = { x: clientX, y: clientY, panX, panY };
  };

  const handlePointerMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDraggingRef.current) return;
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    const deltaX = ((clientX - dragStartRef.current.x) / 300) * 100;
    const deltaY = ((clientY - dragStartRef.current.y) / 300) * 100;

    setPanX(Math.max(-50, Math.min(50, dragStartRef.current.panX + deltaX)));
    setPanY(Math.max(-50, Math.min(50, dragStartRef.current.panY + deltaY)));
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <div className="space-y-6">
      {!originalImage ? (
        <DropZone
          title="Upload portrait photo for Passport / Visa"
          subtitle="Conforms to official USA, UK, Schengen, India, Canada, and global biometric specs"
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
                  <UserCheck className="w-4 h-4 text-blue-600" /> Passport Photo Specs
                </h3>
                <button
                  onClick={() => {
                    setOriginalImage(null);
                    setOriginalDataUrl("");
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  Change Photo
                </button>
              </div>

              {/* Country Spec Selector */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Select Country Standard</label>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {PASSPORT_SPECS.map((spec) => (
                    <button
                      key={spec.country}
                      type="button"
                      onClick={() => {
                        setSelectedSpec(spec);
                        if (spec.bgColors.length > 0) setBgColor(spec.bgColors[0]);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                        selectedSpec.country === spec.country
                          ? "border-blue-500 bg-blue-50/70 text-blue-900 ring-2 ring-blue-500/20"
                          : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-base">{spec.flag}</span>
                        <div>
                          <span className="text-xs font-bold block">{spec.country}</span>
                          <span className="text-[11px] text-slate-500">
                            {spec.widthMm} x {spec.heightMm} mm ({spec.widthInch}" x {spec.heightInch}")
                          </span>
                        </div>
                      </div>
                      {selectedSpec.country === spec.country && (
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Color Palette */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-700">Official Background Color</label>
                <div className="flex items-center gap-2">
                  {[
                    { c: "#FFFFFF", l: "White (US/India/Global)" },
                    { c: "#F0F0F0", l: "Light Gray (UK/EU)" },
                    { c: "#E3F2FD", l: "Light Blue (China/Visa)" },
                    { c: "#F8F9FA", l: "Off-White" },
                  ].map((item) => (
                    <button
                      key={item.c}
                      type="button"
                      onClick={() => setBgColor(item.c)}
                      className={`w-9 h-9 rounded-xl border-2 shadow-xs transition-transform cursor-pointer ${
                        bgColor === item.c ? "scale-110 border-blue-600 ring-2 ring-blue-500/30" : "border-slate-300"
                      }`}
                      style={{ backgroundColor: item.c }}
                      title={item.l}
                    />
                  ))}
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-9 h-9 rounded-xl border border-slate-300 cursor-pointer p-0.5"
                    title="Custom color"
                  />
                </div>
              </div>

              {/* Face Alignment & Zoom Sliders */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Zoom Head Size</label>
                  <span className="text-xs font-mono font-bold text-slate-700">{zoom.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.8"
                  max="2.2"
                  step="0.02"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-medium text-slate-500">Pan Horizontal (X)</label>
                    <input
                      type="range"
                      min="-40"
                      max="40"
                      value={panX}
                      onChange={(e) => setPanX(parseInt(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-500">Pan Vertical (Y)</label>
                    <input
                      type="range"
                      min="-40"
                      max="40"
                      value={panY}
                      onChange={(e) => setPanY(parseInt(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showBiometricGuides}
                      onChange={(e) => setShowBiometricGuides(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span>Show Biometric Face Alignment Guides</span>
                  </label>
                  <button
                    onClick={resetAdjustments}
                    className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </div>
              </div>

              {/* Print Sheet Selection */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-700">Printable Sheet Layout</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setPrintSheetType("4x6")}
                    className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
                      printSheetType === "4x6"
                        ? "border-blue-500 bg-blue-50/70 text-blue-900 font-bold"
                        : "border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    <span className="text-xs block">4x6" Photo Sheet</span>
                    <span className="text-[10px] text-slate-400 font-normal">Cost-effective print</span>
                  </button>
                  <button
                    onClick={() => setPrintSheetType("a4")}
                    className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
                      printSheetType === "a4"
                        ? "border-blue-500 bg-blue-50/70 text-blue-900 font-bold"
                        : "border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    <span className="text-xs block">A4 Document Sheet</span>
                    <span className="text-[10px] text-slate-400 font-normal">12+ photos with lines</span>
                  </button>
                </div>
              </div>

              {/* Download Buttons */}
              <div className="pt-2 space-y-2">
                <button
                  onClick={() =>
                    downloadFile(
                      singlePhotoDataUrl,
                      `${filename}_passport_${activeWidthMm}x${activeHeightMm}mm.jpg`
                    )
                  }
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Single Digital Photo</span>
                </button>

                <button
                  onClick={() =>
                    downloadFile(
                      printSheetDataUrl,
                      `${filename}_printable_sheet_${printSheetType}.jpg`
                    )
                  }
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-black text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Download Multi-Photo Printable Sheet ({printSheetType.toUpperCase()})</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Passport Viewport Right Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Biometric Viewport (Drag photo to center face)
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {selectedSpec.notes}
                  </p>
                </div>
              </div>

              {/* Main Photo Card with Biometric Guides */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-6 p-4 bg-slate-100 rounded-2xl border border-slate-200">
                {/* Single Photo with Guides */}
                <div className="flex flex-col items-center">
                  <span className="text-xs font-bold text-slate-600 mb-2">
                    Single Photo ({activeWidthMm} × {activeHeightMm} mm @ 300 DPI)
                  </span>

                  <div
                    onMouseDown={handlePointerDown}
                    onMouseMove={handlePointerMove}
                    onMouseUp={handlePointerUp}
                    onTouchStart={handlePointerDown}
                    onTouchMove={handlePointerMove}
                    onTouchEnd={handlePointerUp}
                    className="relative overflow-hidden rounded-lg shadow-xl border-2 border-slate-400/80 cursor-grab active:cursor-grabbing select-none"
                    style={{
                      width: "240px",
                      height: `${(activeHeightMm / activeWidthMm) * 240}px`,
                      maxHeight: "340px",
                    }}
                  >
                    {singlePhotoDataUrl && (
                      <img
                        src={singlePhotoDataUrl}
                        alt="Passport Preview"
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    )}

                    {/* Biometric Guide Overlays */}
                    {showBiometricGuides && (
                      <div className="absolute inset-0 pointer-events-none">
                        {/* Crown / Top of Head guide (approx 15% from top) */}
                        <div className="absolute top-[14%] left-0 right-0 border-t-2 border-dashed border-emerald-500 flex justify-end pr-1">
                          <span className="text-[9px] font-bold text-emerald-800 bg-emerald-100/90 px-1 rounded -mt-2">
                            Top of Head
                          </span>
                        </div>

                        {/* Eye Line guide (approx 45% from top) */}
                        <div className="absolute top-[44%] left-0 right-0 border-t-2 border-dashed border-blue-500 flex justify-end pr-1">
                          <span className="text-[9px] font-bold text-blue-800 bg-blue-100/90 px-1 rounded -mt-2">
                            Eye Level
                          </span>
                        </div>

                        {/* Chin guide (approx 78% from top) */}
                        <div className="absolute top-[78%] left-0 right-0 border-t-2 border-dashed border-amber-500 flex justify-end pr-1">
                          <span className="text-[9px] font-bold text-amber-800 bg-amber-100/90 px-1 rounded -mt-2">
                            Chin Base
                          </span>
                        </div>

                        {/* Vertical Center guide */}
                        <div className="absolute top-0 bottom-0 left-1/2 border-l border-dashed border-white/60" />

                        {/* Head Oval Silhouette silhouette for visual centering */}
                        <div className="absolute top-[16%] left-[20%] right-[20%] bottom-[20%] rounded-full border-2 border-white/50" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Print Sheet Mini Preview */}
                <div className="flex flex-col items-center">
                  <span className="text-xs font-bold text-slate-600 mb-2">
                    Printable Sheet ({printSheetType.toUpperCase()})
                  </span>
                  <div className="w-48 h-32 rounded-lg border border-slate-300 bg-white p-1 shadow-md flex items-center justify-center overflow-hidden">
                    {printSheetDataUrl ? (
                      <img
                        src={printSheetDataUrl}
                        alt="Print Sheet"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[10px] text-slate-400">Rendering sheet...</span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 mt-2 text-center">
                    Includes precision cut lines for scissors / paper trimmer.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
