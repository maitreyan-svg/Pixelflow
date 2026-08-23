import React, { useState } from "react";
import {
  Layers,
  Search,
  ShieldCheck,
  Zap,
  ArrowLeft,
  Grid,
  Maximize2,
  Minimize2,
  RefreshCw,
  Crop,
  FileUp,
  FileDown,
  UserCheck,
  Scissors,
  Image as ImageIcon,
  ScanText,
  Sparkles,
} from "lucide-react";
import { ToolId, ToolMetadata } from "../../types";
import { TOOLS_METADATA } from "../../data/tools";

interface HeaderProps {
  activeToolId: ToolId | null;
  onSelectTool: (toolId: ToolId | null) => void;
}

const ICON_MAP: Record<string, React.ElementType> = {
  Maximize2,
  Minimize2,
  RefreshCw,
  Crop,
  FileUp,
  FileDown,
  UserCheck,
  Scissors,
  Image: ImageIcon,
  ScanText,
  FileText: ScanText,
};

export const Header: React.FC<HeaderProps> = ({ activeToolId, onSelectTool }) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const activeTool = activeToolId
    ? TOOLS_METADATA.find((t) => t.id === activeToolId)
    : null;

  const filteredTools = searchQuery.trim()
    ? TOOLS_METADATA.filter(
        (t) =>
          t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.shortDesc.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : TOOLS_METADATA;

  return (
    <header className="flex items-center justify-between px-6 sm:px-10 py-4 sm:py-5 bg-white border-b border-slate-200 shadow-xs sticky top-0 z-30">
      <div className="flex items-center gap-4">
        {activeTool ? (
          <button
            onClick={() => onSelectTool(null)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-indigo-50 border border-slate-200 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">All Tools</span>
          </button>
        ) : null}

        <div
          onClick={() => onSelectTool(null)}
          className="flex items-center gap-2.5 cursor-pointer select-none group"
        >
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
            <Layers className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">
            Pixel<span className="text-indigo-600">Flow</span>
          </span>
        </div>
      </div>

      {/* Nav Links & Action */}
      <nav className="flex items-center gap-4 sm:gap-6">
        <button
          onClick={() => onSelectTool(null)}
          className={`text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
            !activeToolId ? "text-indigo-600 font-semibold" : "text-slate-600 hover:text-indigo-600"
          }`}
        >
          All Tools
        </button>

        {/* Quick Launch Dropdown */}
        <div className="relative">
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer py-1 px-2 rounded-lg hover:bg-slate-50"
          >
            <Grid className="w-4 h-4 text-slate-500" />
            <span className="hidden md:inline">Quick Switch</span>
          </button>

          {searchOpen && (
            <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Quick Switch Tool
                </span>
                <span className="text-[10px] text-slate-400 font-medium">10 Available</span>
              </div>
              <div className="max-h-80 overflow-y-auto p-1 space-y-1">
                {filteredTools.map((tool) => {
                  const IconComp = ICON_MAP[tool.icon] || Grid;
                  return (
                    <button
                      key={tool.id}
                      onClick={() => {
                        onSelectTool(tool.id);
                        setSearchOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition-colors cursor-pointer ${
                        activeToolId === tool.id
                          ? "bg-indigo-50 text-indigo-700 font-semibold"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs ${
                          activeToolId === tool.id
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium truncate">{tool.name}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Privacy Pill */}
        <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Client-Side Privacy</span>
        </div>

        {/* Primary CTA */}
        <button
          onClick={() => {
            if (activeToolId) onSelectTool(null);
          }}
          className="bg-indigo-600 text-white px-4 sm:px-5 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold hover:bg-indigo-700 transition-all shadow-xs cursor-pointer"
        >
          {activeToolId ? "All Tools" : "Get Started"}
        </button>
      </nav>
    </header>
  );
};
