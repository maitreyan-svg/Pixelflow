import React, { useState, useEffect, useRef } from "react";
import {
  Image as ImageIcon,
  Download,
  UploadCloud,
  Sliders,
  Palette,
  Layers,
  Sparkles,
  Move,
  RotateCcw,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import {
  loadImage,
  readFileAsDataURL,
  removeBackgroundClientSide,
  downloadFile,
} from "../../utils/imageUtils";

interface BackdropPreset {
  id: string;
  name: string;
  type: "color" | "gradient" | "image";
  value: string;
}

const BACKDROP_PRESETS: BackdropPreset[] = [
  // Solid Colors
  { id: "col-white", name: "Pure White", type: "color", value: "#FFFFFF" },
  { id: "col-cream", name: "Warm Cream", type: "color", value: "#FDFBF7" },
  { id: "col-slate", name: "Studio Grey", type: "color", value: "#334155" },
  { id: "col-black", name: "Deep Charcoal", type: "color", value: "#0F172A" },
  { id: "col-blue", name: "Pastel Blue", type: "color", value: "#E0F2FE" },
  { id: "col-emerald", name: "Sage Mint", type: "color", value: "#ECFDF5" },
  { id: "col-rose", name: "Blush Pink", type: "color", value: "#FFF1F2" },
  { id: "col-amber", name: "Warm Sand", type: "color", value: "#FEF3C7" },

  // Modern Gradients
  { id: "grad-sunset", name: "Sunset Horizon", type: "gradient", value: "linear-gradient(135deg, #ff9a9e 0%, #fecfef 99%, #fecfef 100%)" },
  { id: "grad-ocean", name: "Ocean Mist", type: "gradient", value: "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)" },
  { id: "grad-studio", name: "Studio Vignette", type: "gradient", value: "radial-gradient(circle, #475569 0%, #0f172a 100%)" },
  { id: "grad-cyber", name: "Cyber Glow", type: "gradient", value: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" },
  { id: "grad-warm", name: "Warm Amber", type: "gradient", value: "linear-gradient(135deg, #f6d365 0%, #fda085 100%)" },
  { id: "grad-nordic", name: "Nordic Minimal", type: "gradient", value: "linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)" },

  // Stock Photographic Backdrops
  {
    id: "img-studio",
    name: "Modern Studio",
    type: "image",
    value: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "img-office",
    name: "Bright Wooden Office",
    type: "image",
    value: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "img-nature",
    name: "Park Bokeh",
    type: "image",
    value: "https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=1200&auto=format&fit=crop&q=80",
  },
  {
    id: "img-loft",
    name: "Concrete Loft",
    type: "image",
    value: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&auto=format&fit=crop&q=80",
  },
];

export const BackgroundChanger: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [isolatedSubjectImg, setIsolatedSubjectImg] = useState<HTMLImageElement | null>(null);
  const [filename, setFilename] = useState<string>("background_composite");

  // Backdrop selection
  const [backdropType, setBackdropType] = useState<"preset" | "custom">("preset");
  const [selectedPreset, setSelectedPreset] = useState<BackdropPreset>(BACKDROP_PRESETS[0]);
  const [customBackdropImg, setCustomBackdropImg] = useState<HTMLImageElement | null>(null);

  // Subject adjustments
  const [subjectScale, setSubjectScale] = useState<number>(0.85);
  const [subjectPanX, setSubjectPanX] = useState<number>(0);
  const [subjectPanY, setSubjectPanY] = useState<number>(10);

  // Shadow effects
  const [enableShadow, setEnableShadow] = useState<boolean>(true);
  const [shadowBlur, setShadowBlur] = useState<number>(20);
  const [shadowOpacity, setShadowOpacity] = useState<number>(0.4);
  const [shadowOffsetY, setShadowOffsetY] = useState<number>(15);

  // Output
  const [compositeDataUrl, setCompositeDataUrl] = useState<string>("");
  const [isRendering, setIsRendering] = useState<boolean>(false);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setFilename(file.name.replace(/\.[^/.]+$/, ""));
    const dataUrl = await readFileAsDataURL(file);
    const img = await loadImage(dataUrl);
    setOriginalImage(img);

    // Isolate subject
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    removeBackgroundClientSide(canvas, { tolerance: 30, feather: 3, sampleCorners: true });
    const isolatedImg = await loadImage(canvas.toDataURL("image/png"));
    setIsolatedSubjectImg(isolatedImg);
  };

  const handleSample = async (url: string, name: string) => {
    setFilename(name.replace(/\.[^/.]+$/, ""));
    const img = await loadImage(url);
    setOriginalImage(img);

    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0);
    removeBackgroundClientSide(canvas, { tolerance: 30, feather: 3, sampleCorners: true });
    const isolatedImg = await loadImage(canvas.toDataURL("image/png"));
    setIsolatedSubjectImg(isolatedImg);
  };

  const handleCustomBackdropFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const dataUrl = await readFileAsDataURL(file);
      const img = await loadImage(dataUrl);
      setCustomBackdropImg(img);
      setBackdropType("custom");
    }
  };

  // Render composite canvas
  useEffect(() => {
    if (!isolatedSubjectImg) return;

    setIsRendering(true);
    const timer = setTimeout(async () => {
      const targetW = 1200;
      const targetH = 1200;

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d")!;

      // 1. Draw Backdrop
      if (backdropType === "custom" && customBackdropImg) {
        ctx.drawImage(customBackdropImg, 0, 0, targetW, targetH);
      } else if (selectedPreset.type === "color") {
        ctx.fillStyle = selectedPreset.value;
        ctx.fillRect(0, 0, targetW, targetH);
      } else if (selectedPreset.type === "gradient") {
        // Create canvas gradient
        const grad = ctx.createLinearGradient(0, 0, targetW, targetH);
        if (selectedPreset.id === "grad-sunset") {
          grad.addColorStop(0, "#ff9a9e");
          grad.addColorStop(1, "#fecfef");
        } else if (selectedPreset.id === "grad-ocean") {
          grad.addColorStop(0, "#a1c4fd");
          grad.addColorStop(1, "#c2e9fb");
        } else if (selectedPreset.id === "grad-cyber") {
          grad.addColorStop(0, "#667eea");
          grad.addColorStop(1, "#764ba2");
        } else if (selectedPreset.id === "grad-warm") {
          grad.addColorStop(0, "#f6d365");
          grad.addColorStop(1, "#fda085");
        } else {
          grad.addColorStop(0, "#e2e8f0");
          grad.addColorStop(1, "#94a3b8");
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, targetW, targetH);
      } else if (selectedPreset.type === "image") {
        try {
          const bgImg = await loadImage(selectedPreset.value);
          ctx.drawImage(bgImg, 0, 0, targetW, targetH);
        } catch {
          ctx.fillStyle = "#E2E8F0";
          ctx.fillRect(0, 0, targetW, targetH);
        }
      }

      // 2. Calculate subject positioning
      const subAspect = isolatedSubjectImg.width / isolatedSubjectImg.height;
      let drawW = targetW * subjectScale;
      let drawH = drawW / subAspect;

      if (drawH > targetH * 0.9) {
        drawH = targetH * 0.9 * subjectScale;
        drawW = drawH * subAspect;
      }

      const posX = (targetW - drawW) / 2 + (subjectPanX / 100) * targetW;
      const posY = (targetH - drawH) / 2 + (subjectPanY / 100) * targetH;

      // 3. Drop Shadow
      if (enableShadow) {
        ctx.save();
        ctx.shadowColor = `rgba(0, 0, 0, ${shadowOpacity})`;
        ctx.shadowBlur = shadowBlur;
        ctx.shadowOffsetY = shadowOffsetY;
        ctx.shadowOffsetX = 0;
        ctx.drawImage(isolatedSubjectImg, posX, posY, drawW, drawH);
        ctx.restore();
      }

      // 4. Draw Main Subject on top
      ctx.drawImage(isolatedSubjectImg, posX, posY, drawW, drawH);

      setCompositeDataUrl(canvas.toDataURL("image/jpeg", 0.95));
      setIsRendering(false);
    }, 80);

    return () => clearTimeout(timer);
  }, [
    isolatedSubjectImg,
    backdropType,
    selectedPreset,
    customBackdropImg,
    subjectScale,
    subjectPanX,
    subjectPanY,
    enableShadow,
    shadowBlur,
    shadowOpacity,
    shadowOffsetY,
  ]);

  const handleDownload = () => {
    if (!compositeDataUrl) return;
    downloadFile(compositeDataUrl, `${filename}_new_background.jpg`);
  };

  return (
    <div className="space-y-6">
      {!isolatedSubjectImg ? (
        <DropZone
          title="Upload photo to change background"
          subtitle="Isolate subjects and place them in aesthetic studio colors, gradients, or custom backdrops"
          sampleCategory="product"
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
                  <Palette className="w-4 h-4 text-blue-600" /> New Background Theme
                </h3>
                <button
                  onClick={() => {
                    setOriginalImage(null);
                    setIsolatedSubjectImg(null);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  Change Photo
                </button>
              </div>

              {/* Backdrop Presets Grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Choose Backdrop</label>
                  <label className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer">
                    <UploadCloud className="w-3.5 h-3.5" /> Upload Custom
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCustomBackdropFile}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                  {BACKDROP_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSelectedPreset(preset);
                        setBackdropType("preset");
                      }}
                      className={`group relative h-16 rounded-xl border-2 overflow-hidden flex flex-col justify-end p-1.5 transition-all cursor-pointer ${
                        selectedPreset.id === preset.id && backdropType === "preset"
                          ? "border-blue-600 ring-2 ring-blue-500/30 scale-105"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                      style={{
                        background:
                          preset.type === "image"
                            ? `url(${preset.value}) center/cover`
                            : preset.value,
                      }}
                    >
                      <span className="text-[10px] font-bold text-white bg-black/60 backdrop-blur-xs px-1 rounded truncate">
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject Scaling & Positioning */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Subject Scale</label>
                  <span className="text-xs font-mono font-bold text-slate-700">
                    {Math.round(subjectScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.3"
                  max="1.3"
                  step="0.02"
                  value={subjectScale}
                  onChange={(e) => setSubjectScale(parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-medium text-slate-500">Position X</label>
                    <input
                      type="range"
                      min="-40"
                      max="40"
                      value={subjectPanX}
                      onChange={(e) => setSubjectPanX(parseInt(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-slate-500">Position Y</label>
                    <input
                      type="range"
                      min="-40"
                      max="40"
                      value={subjectPanY}
                      onChange={(e) => setSubjectPanY(parseInt(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Realistic Drop Shadow */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableShadow}
                      onChange={(e) => setEnableShadow(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span>Realistic Ground Drop Shadow</span>
                  </label>
                </div>

                {enableShadow && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="text-[11px] text-slate-500">Shadow Softness</span>
                      <input
                        type="range"
                        min="5"
                        max="50"
                        value={shadowBlur}
                        onChange={(e) => setShadowBlur(parseInt(e.target.value))}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">Shadow Opacity</span>
                      <input
                        type="range"
                        min="0.1"
                        max="0.8"
                        step="0.05"
                        value={shadowOpacity}
                        onChange={(e) => setShadowOpacity(parseFloat(e.target.value))}
                        className="w-full accent-blue-600 cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Download CTA */}
              <button
                onClick={handleDownload}
                disabled={!compositeDataUrl || isRendering}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-semibold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Composited Image</span>
              </button>
            </div>
          </div>

          {/* Preview Right Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Live Backdrop Composite Preview
                </span>
                <span className="text-xs font-mono font-bold text-slate-600">
                  {selectedPreset.name}
                </span>
              </div>

              <div className="min-h-[380px] max-h-[520px] rounded-2xl border border-slate-200 bg-slate-900 flex items-center justify-center p-4 overflow-hidden">
                {compositeDataUrl ? (
                  <img
                    src={compositeDataUrl}
                    alt="Composite Result"
                    className="max-h-[460px] max-w-full object-contain rounded-lg shadow-2xl"
                  />
                ) : (
                  <div className="text-slate-400 text-xs">Compositing backdrop...</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
