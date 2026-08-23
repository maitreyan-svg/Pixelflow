import React, { useState } from "react";
import {
  FileUp,
  Download,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  Layers,
  FileText,
  Eye,
  Sliders,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import {
  loadImage,
  readFileAsDataURL,
  createPdfFromImages,
  downloadFile,
  formatBytes,
} from "../../utils/imageUtils";

interface ImagePdfItem {
  id: string;
  name: string;
  dataUrl: string;
  width: number;
  height: number;
  size: number;
}

export const ImageToPdf: React.FC = () => {
  const [images, setImages] = useState<ImagePdfItem[]>([]);
  const [pdfTitle, setPdfTitle] = useState<string>("Document");
  const [pageSize, setPageSize] = useState<"a4" | "letter" | "fit" | "a3" | "a5">("a4");
  const [orientation, setOrientation] = useState<"p" | "l" | "auto">("p");
  const [marginMm, setMarginMm] = useState<number>(10);
  const [imagesPerPage, setImagesPerPage] = useState<1 | 2 | 4>(1);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const handleFiles = async (files: File[]) => {
    const newItems: ImagePdfItem[] = [];
    for (const file of files) {
      const dataUrl = await readFileAsDataURL(file);
      const img = await loadImage(dataUrl);
      newItems.push({
        id: Math.random().toString(36).substring(2, 9),
        name: file.name.replace(/\.[^/.]+$/, ""),
        dataUrl,
        width: img.width,
        height: img.height,
        size: file.size,
      });
    }
    setImages((prev) => [...prev, ...newItems]);
  };

  const handleSample = async (url: string, name: string) => {
    const img = await loadImage(url);
    setImages((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substring(2, 9),
        name: name.replace(/\.[^/.]+$/, ""),
        dataUrl: url,
        width: img.width,
        height: img.height,
        size: 340 * 1024,
      },
    ]);
  };

  const moveImage = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    const copy = [...images];
    const temp = copy[index];
    copy[index] = copy[targetIndex];
    copy[targetIndex] = temp;
    setImages(copy);
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((i) => i.id !== id));
  };

  const handleGeneratePdf = async () => {
    if (images.length === 0) return;
    setIsGenerating(true);

    try {
      const pdfBlob = await createPdfFromImages(images, {
        pageSize,
        orientation,
        marginMm,
        imagesPerPage,
      });

      downloadFile(pdfBlob, `${pdfTitle || "document"}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {images.length === 0 ? (
        <DropZone
          multiple={true}
          title="Upload images to convert to PDF"
          subtitle="Combine multiple JPGs, PNGs, and WebPs into a professional PDF file"
          sampleCategory="document"
          onFilesSelected={handleFiles}
          onSampleSelected={handleSample}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Settings Left Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-600" /> PDF Document Settings
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {images.length} {images.length === 1 ? "page" : "pages"}
                </span>
              </div>

              {/* Title input */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Document Filename</label>
                <div className="flex items-center">
                  <input
                    type="text"
                    value={pdfTitle}
                    onChange={(e) => setPdfTitle(e.target.value)}
                    placeholder="My_Document"
                    className="w-full px-3 py-2 text-sm rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 focus:bg-white"
                  />
                  <span className="px-3 py-2 text-xs font-bold text-slate-500 bg-slate-100 border border-slate-200 rounded-r-xl">
                    .pdf
                  </span>
                </div>
              </div>

              {/* Page Format */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Page Format</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setPageSize("a4")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      pageSize === "a4" ? "bg-white text-blue-700 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    A4 Standard
                  </button>
                  <button
                    onClick={() => setPageSize("letter")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      pageSize === "letter" ? "bg-white text-blue-700 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    US Letter
                  </button>
                  <button
                    onClick={() => setPageSize("fit")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      pageSize === "fit" ? "bg-white text-blue-700 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    Fit to Image
                  </button>
                </div>
              </div>

              {/* Orientation */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Orientation</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => setOrientation("p")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      orientation === "p" ? "bg-white text-blue-700 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    Portrait (Vertical)
                  </button>
                  <button
                    onClick={() => setOrientation("l")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      orientation === "l" ? "bg-white text-blue-700 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    Landscape
                  </button>
                  <button
                    onClick={() => setOrientation("auto")}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      orientation === "auto" ? "bg-white text-blue-700 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    Auto-Match
                  </button>
                </div>
              </div>

              {/* Layout: Images Per Page */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Images Per Page</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 1, label: "1 per Page", desc: "Full size" },
                    { id: 2, label: "2 per Page", desc: "Dual grid" },
                    { id: 4, label: "4 per Page", desc: "Contact sheet" },
                  ].map((lo) => (
                    <button
                      key={lo.id}
                      type="button"
                      onClick={() => setImagesPerPage(lo.id as any)}
                      className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
                        imagesPerPage === lo.id
                          ? "border-blue-500 bg-blue-50/60 text-blue-800 font-bold ring-2 ring-blue-500/20"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span className="text-xs block">{lo.label}</span>
                      <span className="text-[10px] text-slate-400 font-normal">{lo.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Margins */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-slate-700">Page Margins</label>
                  <span className="text-xs font-mono font-bold text-slate-600">{marginMm} mm</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { l: "None (0mm)", v: 0 },
                    { l: "Small (5mm)", v: 5 },
                    { l: "Normal (10mm)", v: 10 },
                    { l: "Large (20mm)", v: 20 },
                  ].map((m) => (
                    <button
                      key={m.v}
                      type="button"
                      onClick={() => setMarginMm(m.v)}
                      className={`py-1 text-[11px] rounded-lg border font-medium cursor-pointer ${
                        marginMm === m.v
                          ? "bg-blue-600 text-white border-blue-600 font-bold"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {m.l}
                    </button>
                  ))}
                </div>
              </div>

              {/* Download CTA */}
              <button
                onClick={handleGeneratePdf}
                disabled={isGenerating || images.length === 0}
                className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white font-semibold text-sm shadow-md shadow-rose-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isGenerating ? "Compiling PDF..." : "Download PDF Document"}</span>
              </button>
            </div>
          </div>

          {/* Image Pages Ordering Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Page Order & Arrangement ({images.length})
                </span>
                <label className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" /> Add More Photos
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files) handleFiles(Array.from(e.target.files));
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[500px] overflow-y-auto pr-1">
                {images.map((item, idx) => (
                  <div
                    key={item.id}
                    className="relative group rounded-xl border border-slate-200 bg-slate-50 p-2 flex flex-col items-center shadow-xs hover:border-blue-400 transition-all"
                  >
                    <div className="absolute top-3 left-3 w-6 h-6 rounded-full bg-slate-900/80 backdrop-blur-md text-white font-mono text-xs font-bold flex items-center justify-center shadow-sm">
                      {idx + 1}
                    </div>

                    <img
                      src={item.dataUrl}
                      alt={item.name}
                      className="w-full h-32 object-contain rounded-lg bg-white border border-slate-100"
                    />

                    <div className="w-full mt-2 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-slate-700 truncate max-w-[90px]">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => moveImage(idx, "up")}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 text-slate-600 cursor-pointer"
                        >
                          <MoveUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => moveImage(idx, "down")}
                          disabled={idx === images.length - 1}
                          className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 text-slate-600 cursor-pointer"
                        >
                          <MoveDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => removeImage(item.id)}
                          className="p-1 rounded hover:bg-rose-100 text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
