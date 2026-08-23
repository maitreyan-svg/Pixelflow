import React, { useState } from "react";
import {
  Maximize2,
  Minimize2,
  RefreshCw,
  Crop,
  FileUp,
  FileDown,
  UserCheck,
  Scissors,
  Palette,
  FileText,
  Search,
  Sparkles,
  ShieldCheck,
  ArrowLeft,
  ChevronRight,
  Zap,
} from "lucide-react";
import { Header } from "./components/common/Header";
import { TOOLS } from "./data/tools";
import { ToolDefinition, ToolId } from "./types";

// Import all 10 tools
import { ImageResizer } from "./components/tools/ImageResizer";
import { ImageCompressor } from "./components/tools/ImageCompressor";
import { ImageConverter } from "./components/tools/ImageConverter";
import { ImageCropper } from "./components/tools/ImageCropper";
import { ImageToPdf } from "./components/tools/ImageToPdf";
import { PdfToImage } from "./components/tools/PdfToImage";
import { PassportPhotoMaker } from "./components/tools/PassportPhotoMaker";
import { BackgroundRemover } from "./components/tools/BackgroundRemover";
import { BackgroundChanger } from "./components/tools/BackgroundChanger";
import { ImageToTextOcr } from "./components/tools/ImageToTextOcr";

// Professional Polish Theme Color Map for Tool Badges
const TOOL_THEMES: Record<
  ToolId,
  { bg: string; text: string; border: string; activeBorder: string }
> = {
  resizer: {
    bg: "bg-indigo-50",
    text: "text-indigo-600",
    border: "border-indigo-100",
    activeBorder: "hover:border-indigo-200",
  },
  compressor: {
    bg: "bg-blue-50",
    text: "text-blue-600",
    border: "border-blue-100",
    activeBorder: "hover:border-blue-200",
  },
  converter: {
    bg: "bg-teal-50",
    text: "text-teal-600",
    border: "border-teal-100",
    activeBorder: "hover:border-teal-200",
  },
  "image-to-pdf": {
    bg: "bg-emerald-50",
    text: "text-emerald-600",
    border: "border-emerald-100",
    activeBorder: "hover:border-emerald-200",
  },
  "background-remover": {
    bg: "bg-rose-50",
    text: "text-rose-600",
    border: "border-rose-100",
    activeBorder: "hover:border-rose-200",
  },
  cropper: {
    bg: "bg-amber-50",
    text: "text-amber-600",
    border: "border-amber-100",
    activeBorder: "hover:border-amber-200",
  },
  "pdf-to-image": {
    bg: "bg-orange-50",
    text: "text-orange-600",
    border: "border-orange-100",
    activeBorder: "hover:border-orange-200",
  },
  "passport-photo": {
    bg: "bg-cyan-50",
    text: "text-cyan-600",
    border: "border-cyan-100",
    activeBorder: "hover:border-cyan-200",
  },
  "background-changer": {
    bg: "bg-violet-50",
    text: "text-violet-600",
    border: "border-violet-100",
    activeBorder: "hover:border-violet-200",
  },
  "image-to-text": {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
    activeBorder: "hover:border-slate-300",
  },
};

export default function App() {
  const [activeToolId, setActiveToolId] = useState<ToolId | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("" );
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const activeTool = TOOLS.find((t) => t.id === activeToolId);

  // Filter tools by search and category
  const filteredTools = TOOLS.filter((tool) => {
    const matchesSearch =
      tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tool.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      selectedCategory === "all" || tool.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const getToolIcon = (iconName: string, className: string = "w-6 h-6") => {
    switch (iconName) {
      case "Maximize2":
        return <Maximize2 className={className} />;
      case "Minimize2":
        return <Minimize2 className={className} />;
      case "RefreshCw":
        return <RefreshCw className={className} />;
      case "Crop":
        return <Crop className={className} />;
      case "FileUp":
        return <FileUp className={className} />;
      case "FileDown":
        return <FileDown className={className} />;
      case "UserCheck":
        return <UserCheck className={className} />;
      case "Scissors":
        return <Scissors className={className} />;
      case "Palette":
        return <Palette className={className} />;
      case "FileText":
        return <FileText className={className} />;
      default:
        return <Zap className={className} />;
    }
  };

  const renderActiveTool = () => {
    switch (activeToolId) {
      case "resizer":
        return <ImageResizer />;
      case "compressor":
        return <ImageCompressor />;
      case "converter":
        return <ImageConverter />;
      case "cropper":
        return <ImageCropper />;
      case "image-to-pdf":
        return <ImageToPdf />;
      case "pdf-to-image":
        return <PdfToImage />;
      case "passport-photo":
        return <PassportPhotoMaker />;
      case "background-remover":
        return <BackgroundRemover />;
      case "background-changer":
        return <BackgroundChanger />;
      case "image-to-text":
        return <ImageToTextOcr />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900 antialiased" style={{ backgroundColor: "#f8fafc" }}>
      {/* Professional Polish Header */}
      <Header activeToolId={activeToolId} onSelectTool={setActiveToolId} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 lg:px-10 py-8 flex flex-col">
        {activeTool ? (
          /* ACTIVE TOOL VIEW */
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Navigation & Tool Header Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setActiveToolId(null)}
                  className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">All Tools</span>
                </button>

                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${
                      TOOL_THEMES[activeTool.id]?.bg || "bg-indigo-50"
                    } ${TOOL_THEMES[activeTool.id]?.text || "text-indigo-600"} ${
                      TOOL_THEMES[activeTool.id]?.border || "border-indigo-100"
                    }`}
                  >
                    {getToolIcon(activeTool.icon, "w-5 h-5")}
                  </div>
                  <div>
                    <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
                      {activeTool.name}
                      {activeTool.isAiPowered && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <Sparkles className="w-3 h-3 text-indigo-600" /> AI Powered
                        </span>
                      )}
                    </h1>
                    <p className="text-xs text-slate-500 line-clamp-1">{activeTool.description}</p>
                  </div>
                </div>
              </div>

              {/* Privacy Badge */}
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 bg-slate-50 px-3.5 py-1.5 rounded-full border border-slate-200 shrink-0">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>{activeTool.privacyNotice}</span>
              </div>
            </div>

            {/* Active Tool Body */}
            {renderActiveTool()}
          </div>
        ) : (
          /* DASHBOARD VIEW WITH PROFESSIONAL POLISH THEME */
          <div className="space-y-8 animate-in fade-in duration-200 flex-1 flex flex-col">
            {/* Hero Section */}
            <section className="max-w-3xl mx-auto text-center space-y-3 pt-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                The Ultimate Image & PDF Toolbox
              </h1>
              <p className="text-base sm:text-lg text-slate-500">
                Professional-grade tools for your creative workflow. Privacy-first, browser-based, and lightning fast.
              </p>
            </section>

            {/* Search & Category Filter Toolbar */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
              {/* Search Bar */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search tools, formats, or features..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                />
              </div>

              {/* Category Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                {[
                  { id: "all", label: "All 10 Tools" },
                  { id: "edit", label: "Image Editing" },
                  { id: "pdf", label: "PDF Tools" },
                  { id: "ai", label: "AI & Backgrounds" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      selectedCategory === cat.id
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 10 Tools Grid (5-column layout on large screens) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5 flex-1">
              {filteredTools.map((tool) => {
                const theme = TOOL_THEMES[tool.id] || {
                  bg: "bg-indigo-50",
                  text: "text-indigo-600",
                  border: "border-indigo-100",
                  activeBorder: "hover:border-indigo-200",
                };

                return (
                  <div
                    key={tool.id}
                    id={`card-${tool.id}`}
                    onClick={() => setActiveToolId(tool.id)}
                    className="group bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col items-center justify-between text-center cursor-pointer"
                  >
                    <div className="w-full flex flex-col items-center">
                      {/* Icon with theme color & hover zoom */}
                      <div
                        className={`w-12 h-12 ${theme.bg} ${theme.text} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-200`}
                      >
                        {getToolIcon(tool.icon, "w-6 h-6")}
                      </div>

                      {/* Tool Name */}
                      <h3 className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors text-sm sm:text-base">
                        {tool.name}
                      </h3>

                      {/* Tool Short Description */}
                      <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                        {tool.shortDesc}
                      </p>
                    </div>

                    {/* Bottom Tag & Open Indicator */}
                    <div className="w-full pt-4 mt-3 border-t border-slate-100 flex items-center justify-between text-left">
                      <span className="text-[10px] font-medium text-slate-500 px-2 py-0.5 bg-slate-50 rounded-md border border-slate-200/80">
                        {tool.tags[0] || "Tool"}
                      </span>
                      <span className="text-xs font-semibold text-indigo-600 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                        Launch <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Feature Highlights Bento */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 border-t border-slate-200">
              <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start gap-3 shadow-xs">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">100% Client-Side Privacy</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Images & PDFs never leave your browser for local tools. No upload storage.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start gap-3 shadow-xs">
                <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">Instant Acceleration</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Fast HTML5 Canvas and client-side WebAssembly with live preview rendering.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-start gap-3 shadow-xs">
                <div className="p-2 rounded-lg bg-purple-50 text-purple-600 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">Gemini AI Vision OCR</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Superhuman OCR accuracy across scanned documents, tables, and handwriting.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Professional Polish Footer */}
      <footer className="px-6 sm:px-10 py-6 bg-slate-100 flex flex-col sm:flex-row items-center justify-between border-t border-slate-200 gap-4 mt-auto">
        <div className="flex flex-wrap gap-4 sm:gap-6 items-center">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
            Privacy Guaranteed
          </span>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
            No Upload Storage
          </span>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
            100% Free
          </span>
        </div>
        <div className="text-xs text-slate-500">
          © 2024 PixelFlow Labs. Built for professionals.
        </div>
      </footer>
    </div>
  );
}
