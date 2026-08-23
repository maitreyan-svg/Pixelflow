import React, { useState } from "react";
import {
  FileDown,
  Download,
  FileArchive,
  Eye,
  Sliders,
  Layers,
  Sparkles,
  FileText,
  CheckCircle2,
} from "lucide-react";
import { DropZone } from "../common/DropZone";
import {
  readFileAsArrayBuffer,
  renderPdfPages,
  downloadFile,
  downloadZip,
  formatBytes,
} from "../../utils/imageUtils";
import { jsPDF } from "jspdf";

interface RenderedPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export const PdfToImage: React.FC = () => {
  const [pdfBuffer, setPdfBuffer] = useState<ArrayBuffer | null>(null);
  const [pdfFilename, setPdfFilename] = useState<string>("document");
  const [fileSize, setFileSize] = useState<number>(0);
  const [renderedPages, setRenderedPages] = useState<RenderedPage[]>([]);

  // Settings
  const [format, setFormat] = useState<"image/png" | "image/jpeg" | "image/webp">("image/png");
  const [scale, setScale] = useState<number>(2.0); // 2x = ~300 DPI
  const [pageRangeStr, setPageRangeStr] = useState<string>("");
  const [isRendering, setIsRendering] = useState<boolean>(false);

  const handlePdfFile = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setPdfFilename(file.name.replace(/\.[^/.]+$/, ""));
    setFileSize(file.size);
    const buffer = await readFileAsArrayBuffer(file);
    setPdfBuffer(buffer);
    renderPages(buffer, scale, format, pageRangeStr);
  };

  // Generate a mock multi-page demo PDF if user clicks sample
  const handleSamplePdf = async () => {
    const doc = new jsPDF();
    // Page 1
    doc.setFontSize(22);
    doc.setTextColor(30, 41, 59);
    doc.text("Toolbox Annual Report", 20, 30);
    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text("Executive Summary & Product Architecture", 20, 45);
    doc.setFillColor(59, 130, 246);
    doc.roundedRect(20, 60, 170, 40, 4, 4, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text("10-in-1 Image & PDF Engine", 30, 85);

    // Page 2
    doc.addPage();
    doc.setFontSize(20);
    doc.setTextColor(30, 41, 59);
    doc.text("Page 2: Performance Metrics", 20, 30);
    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139);
    doc.text("100% In-Browser Client Side Processing", 20, 50);
    doc.text("Zero server file storage for enhanced privacy.", 20, 60);

    const pdfBlob = doc.output("blob");
    const buffer = await pdfBlob.arrayBuffer();
    setPdfFilename("sample_annual_report");
    setFileSize(pdfBlob.size);
    setPdfBuffer(buffer);
    renderPages(buffer, scale, format, pageRangeStr);
  };

  const renderPages = async (
    buffer: ArrayBuffer,
    renderScale: number,
    renderFormat: "image/png" | "image/jpeg" | "image/webp",
    rangeStr: string
  ) => {
    setIsRendering(true);
    try {
      let parsedRange: number[] | undefined = undefined;
      if (rangeStr.trim()) {
        const parts = rangeStr.split(",");
        const set = new Set<number>();
        parts.forEach((p) => {
          if (p.includes("-")) {
            const [start, end] = p.split("-").map((n) => parseInt(n.trim()));
            if (!isNaN(start) && !isNaN(end)) {
              for (let i = start; i <= end; i++) set.add(i);
            }
          } else {
            const n = parseInt(p.trim());
            if (!isNaN(n)) set.add(n);
          }
        });
        parsedRange = Array.from(set);
      }

      const pages = await renderPdfPages(buffer, {
        scale: renderScale,
        format: renderFormat,
        pageRange: parsedRange,
      });

      setRenderedPages(pages);
    } catch (err) {
      console.error("PDF Render failed:", err);
    } finally {
      setIsRendering(false);
    }
  };

  const handleDownloadSingle = (page: RenderedPage) => {
    const ext = format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
    downloadFile(page.dataUrl, `${pdfFilename}_page_${page.pageNumber}.${ext}`);
  };

  const handleDownloadAllZip = async () => {
    if (renderedPages.length === 0) return;
    const ext = format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
    const files = renderedPages.map((p) => ({
      name: `${pdfFilename}_page_${p.pageNumber}.${ext}`,
      dataUrl: p.dataUrl,
    }));
    await downloadZip(files, `${pdfFilename}_images_${ext}.zip`);
  };

  return (
    <div className="space-y-6">
      {!pdfBuffer ? (
        <div className="space-y-4">
          <DropZone
            accept="application/pdf"
            title="Upload PDF to convert to Images"
            subtitle="Extract pages into crystal-clear PNG, JPG, or WEBP at 300+ DPI"
            showSampleSelector={false}
            onFilesSelected={handlePdfFile}
          />
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Don't have a PDF file on hand?
            </span>
            <button
              onClick={handleSamplePdf}
              className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-xs transition-colors cursor-pointer"
            >
              Load Sample 2-Page PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Settings Left Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-blue-600" /> Rendering Options
                </h3>
                <button
                  onClick={() => {
                    setPdfBuffer(null);
                    setRenderedPages([]);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  Change PDF
                </button>
              </div>

              {/* Document Info */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                <FileText className="w-8 h-8 text-rose-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{pdfFilename}.pdf</p>
                  <p className="text-[11px] text-slate-500 font-mono">{formatBytes(fileSize)}</p>
                </div>
              </div>

              {/* Format Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Image Output Format</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    onClick={() => {
                      setFormat("image/png");
                      if (pdfBuffer) renderPages(pdfBuffer, scale, "image/png", pageRangeStr);
                    }}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      format === "image/png" ? "bg-white text-blue-700 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    PNG (Sharp)
                  </button>
                  <button
                    onClick={() => {
                      setFormat("image/jpeg");
                      if (pdfBuffer) renderPages(pdfBuffer, scale, "image/jpeg", pageRangeStr);
                    }}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      format === "image/jpeg" ? "bg-white text-blue-700 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    JPG (Photo)
                  </button>
                  <button
                    onClick={() => {
                      setFormat("image/webp");
                      if (pdfBuffer) renderPages(pdfBuffer, scale, "image/webp", pageRangeStr);
                    }}
                    className={`py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                      format === "image/webp" ? "bg-white text-blue-700 shadow-xs font-bold" : "text-slate-600"
                    }`}
                  >
                    WEBP
                  </button>
                </div>
              </div>

              {/* Resolution / DPI */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Resolution Scale (DPI)</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 1.0, label: "1x (150 DPI)", desc: "Standard" },
                    { id: 2.0, label: "2x (300 DPI)", desc: "Retina / Print" },
                    { id: 3.0, label: "3x (450 DPI)", desc: "Ultra Sharp" },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setScale(s.id);
                        if (pdfBuffer) renderPages(pdfBuffer, s.id, format, pageRangeStr);
                      }}
                      className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
                        scale === s.id
                          ? "border-blue-500 bg-blue-50/60 text-blue-800 font-bold ring-2 ring-blue-500/20"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span className="text-xs block">{s.label}</span>
                      <span className="text-[10px] text-slate-400 font-normal">{s.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Page Range filter */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Page Range (Optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. 1-3, 5 or leave empty for all"
                    value={pageRangeStr}
                    onChange={(e) => setPageRangeStr(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (pdfBuffer) renderPages(pdfBuffer, scale, format, pageRangeStr);
                    }}
                    className="px-3 py-2 bg-slate-800 text-white rounded-xl text-xs font-semibold hover:bg-black cursor-pointer shrink-0"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Batch Download ZIP */}
              {renderedPages.length > 0 && (
                <button
                  onClick={handleDownloadAllZip}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <FileArchive className="w-4 h-4" />
                  <span>Download All {renderedPages.length} Pages as ZIP</span>
                </button>
              )}
            </div>
          </div>

          {/* Rendered Pages Gallery Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Extracted Pages ({renderedPages.length})
                </span>
                {isRendering && (
                  <span className="text-xs text-blue-600 font-semibold animate-pulse">
                    Rendering high-res pages...
                  </span>
                )}
              </div>

              {renderedPages.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
                  {isRendering ? "Processing PDF..." : "No pages rendered yet."}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[520px] overflow-y-auto pr-1">
                  {renderedPages.map((page) => (
                    <div
                      key={page.pageNumber}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col space-y-2 hover:border-blue-400 transition-all shadow-xs"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">Page {page.pageNumber}</span>
                        <span className="text-slate-400 font-mono">
                          {page.width} × {page.height} px
                        </span>
                      </div>

                      <div className="rounded-lg bg-white border border-slate-200 p-1 flex items-center justify-center max-h-56 overflow-hidden">
                        <img
                          src={page.dataUrl}
                          alt={`Page ${page.pageNumber}`}
                          className="max-h-52 object-contain shadow-xs"
                        />
                      </div>

                      <button
                        onClick={() => handleDownloadSingle(page)}
                        className="w-full py-1.5 px-3 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-slate-700 hover:text-blue-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Page {page.pageNumber}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
