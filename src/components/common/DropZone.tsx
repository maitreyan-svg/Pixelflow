import React, { useRef, useState, useEffect } from "react";
import { UploadCloud, Image as ImageIcon, FileText, Sparkles, Clipboard, Check } from "lucide-react";
import { SAMPLE_IMAGES } from "../../data/tools";
import { formatBytes } from "../../utils/imageUtils";

interface DropZoneProps {
  id?: string;
  accept?: string;
  multiple?: boolean;
  maxSizeMb?: number;
  title?: string;
  subtitle?: string;
  showSampleSelector?: boolean;
  sampleCategory?: string;
  onFilesSelected: (files: File[]) => void;
  onSampleSelected?: (url: string, name: string) => void;
}

export const DropZone: React.FC<DropZoneProps> = ({
  id = "dropzone-upload",
  accept = "image/png,image/jpeg,image/webp,image/avif,image/gif,image/bmp",
  multiple = false,
  maxSizeMb = 50,
  title = "Drag & drop your image here",
  subtitle = "Supports JPG, PNG, WEBP, AVIF, GIF, BMP (up to 50MB)",
  showSampleSelector = true,
  sampleCategory,
  onFilesSelected,
  onSampleSelected,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [pasteFeedback, setPasteFeedback] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Support pasting image from clipboard (Ctrl+V / Cmd+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      const pastedFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image") !== -1) {
          const file = items[i].getAsFile();
          if (file) pastedFiles.push(file);
        }
      }

      if (pastedFiles.length > 0) {
        setPasteFeedback(true);
        setTimeout(() => setPasteFeedback(false), 2000);
        onFilesSelected(multiple ? pastedFiles : [pastedFiles[0]]);
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [multiple, onFilesSelected]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const validFiles = (Array.from(e.dataTransfer.files) as File[]).filter((file: File) => {
        return file.size <= maxSizeMb * 1024 * 1024;
      });
      if (validFiles.length > 0) {
        onFilesSelected(multiple ? validFiles : [validFiles[0]]);
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const validFiles = Array.from(e.target.files) as File[];
      onFilesSelected(multiple ? validFiles : [validFiles[0]]);
    }
  };

  const filteredSamples = sampleCategory
    ? SAMPLE_IMAGES.filter((s) => s.category === sampleCategory)
    : SAMPLE_IMAGES;

  return (
    <div className="w-full space-y-4" id={id}>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`group relative flex flex-col items-center justify-center p-8 sm:p-12 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-200 ${
          isDragging
            ? "border-indigo-500 bg-indigo-50/50 scale-[1.008] shadow-lg shadow-indigo-500/10 ring-4 ring-indigo-500/20"
            : "border-slate-300 hover:border-indigo-400 bg-slate-50/80 hover:bg-slate-100/80"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleFileInputChange}
          className="hidden"
          id={`${id}-file-input`}
        />

        <div className="relative flex items-center justify-center w-16 h-16 mb-4 rounded-2xl bg-white shadow-xs border border-slate-200 group-hover:scale-105 transition-transform duration-200">
          {accept.includes("pdf") ? (
            <FileText className="w-8 h-8 text-rose-500" />
          ) : (
            <UploadCloud className="w-8 h-8 text-indigo-600 group-hover:text-indigo-700 transition-colors" />
          )}
          {pasteFeedback && (
            <div className="absolute -top-2 -right-2 bg-emerald-500 text-white rounded-full p-1 shadow-sm">
              <Check className="w-3.5 h-3.5" />
            </div>
          )}
        </div>

        <h3 className="text-base sm:text-lg font-bold text-slate-800 text-center mb-1">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 text-center max-w-md mb-4 leading-relaxed">
          {subtitle}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            className="px-5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-xs hover:shadow transition-all cursor-pointer"
          >
            Browse Files
          </button>
          <span className="text-xs text-slate-400 font-medium px-3 py-1 bg-white rounded-full border border-slate-200 inline-flex items-center gap-1.5 shadow-2xs">
            <Clipboard className="w-3 h-3 text-slate-400" /> Ctrl+V to paste
          </span>
        </div>
      </div>

      {showSampleSelector && onSampleSelected && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Instant Sample Photography:
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {filteredSamples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSampleSelected(sample.url, `${sample.id}.jpg`);
                }}
                className="group flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-left transition-all cursor-pointer"
              >
                <img
                  src={sample.url}
                  alt={sample.title}
                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0 group-hover:scale-105 transition-transform"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-700 truncate group-hover:text-indigo-600">
                    {sample.title}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">Click to load</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
