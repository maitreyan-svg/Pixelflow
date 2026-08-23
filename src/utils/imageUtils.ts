import confetti from "canvas-confetti";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import * as pdfjsLib from "pdfjs-dist";

// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || "3.11.174"}/pdf.worker.min.js`;

/**
 * Format bytes to readable string (e.g. 1.45 MB)
 */
export function formatBytes(bytes: number, decimals: number = 2): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

/**
 * Trigger celebratory confetti effect on successful download
 */
export function triggerSuccessConfetti() {
  confetti({
    particleCount: 50,
    spread: 60,
    origin: { y: 0.85 },
    colors: ["#3b82f6", "#10b981", "#8b5cf6", "#f59e0b"],
  });
}

/**
 * Load HTMLImageElement from a DataURL or URL safely with CORS
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error("Failed to load image: " + err));
    img.src = src;
  });
}

/**
 * Read a File object as Data URL
 */
export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Read a File object as ArrayBuffer (for PDF)
 */
export function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Download a data URL or Blob directly with a given filename
 */
export function downloadFile(dataUrlOrBlob: string | Blob, filename: string) {
  let url: string;
  let isCreatedUrl = false;

  if (typeof dataUrlOrBlob === "string") {
    url = dataUrlOrBlob;
  } else {
    url = URL.createObjectURL(dataUrlOrBlob);
    isCreatedUrl = true;
  }

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (isCreatedUrl) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  triggerSuccessConfetti();
}

/**
 * Download multiple files packed in a ZIP archive
 */
export async function downloadZip(
  files: { name: string; dataUrl: string }[],
  zipFilename: string
) {
  const zip = new JSZip();

  files.forEach((file) => {
    // Extract base64 part
    const parts = file.dataUrl.split(",");
    const base64Data = parts[1] || parts[0];
    zip.file(file.name, base64Data, { base64: true });
  });

  const blob = await zip.generateAsync({ type: "blob" });
  downloadFile(blob, zipFilename);
}

/**
 * Perform smart image compression with target size (binary search) or quality
 */
export async function compressImageToCanvas(
  img: HTMLImageElement,
  options: {
    quality?: number; // 0.01 to 1.0
    targetSizeBytes?: number;
    mimeType?: string; // 'image/jpeg' | 'image/webp' | 'image/png'
    maxWidth?: number;
    maxHeight?: number;
  }
): Promise<{ dataUrl: string; sizeBytes: number; width: number; height: number }> {
  let { width, height } = img;
  const { maxWidth, maxHeight, mimeType = "image/jpeg" } = options;

  // Scale down if maxWidth or maxHeight is specified
  if (maxWidth && width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }
  if (maxHeight && height > maxHeight) {
    width = Math.round((width * maxHeight) / height);
    height = maxHeight;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  
  // Fill white background for JPEG compression of transparent images
  if (mimeType === "image/jpeg") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
  }
  
  ctx.drawImage(img, 0, 0, width, height);

  // If targetSizeBytes is given, run binary search on quality
  if (options.targetSizeBytes && options.targetSizeBytes > 0 && mimeType !== "image/png") {
    let lowQ = 0.05;
    let highQ = 0.98;
    let bestDataUrl = canvas.toDataURL(mimeType, 0.8);
    let bestSize = Math.round((bestDataUrl.length * 3) / 4);

    for (let iter = 0; iter < 6; iter++) {
      const midQ = (lowQ + highQ) / 2;
      const currentDataUrl = canvas.toDataURL(mimeType, midQ);
      const currentSize = Math.round((currentDataUrl.length * 3) / 4);

      if (currentSize <= options.targetSizeBytes) {
        bestDataUrl = currentDataUrl;
        bestSize = currentSize;
        lowQ = midQ; // Try to get higher quality that still fits
      } else {
        highQ = midQ; // File too large, decrease quality
      }
    }

    return { dataUrl: bestDataUrl, sizeBytes: bestSize, width, height };
  }

  const quality = options.quality !== undefined ? options.quality : 0.8;
  const dataUrl = canvas.toDataURL(mimeType, quality);
  const sizeBytes = Math.round((dataUrl.length * 3) / 4);

  return { dataUrl, sizeBytes, width, height };
}

/**
 * Remove background using color-distance alpha matting & edge refinement
 */
export function removeBackgroundClientSide(
  canvas: HTMLCanvasElement,
  options: {
    tolerance: number; // 1 to 100
    feather: number; // 0 to 10
    sampleCorners: boolean;
    keyColor?: { r: number; g: number; b: number };
  }
): HTMLCanvasElement {
  const ctx = canvas.getContext("2d")!;
  const width = canvas.width;
  const height = canvas.height;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  // Determine target background color from the 4 corners if not provided
  let bgR = 255, bgG = 255, bgB = 255;
  if (options.keyColor) {
    bgR = options.keyColor.r;
    bgG = options.keyColor.g;
    bgB = options.keyColor.b;
  } else {
    // Average top-left, top-right, bottom-left, bottom-right corners
    const cornerIndices = [
      0, // (0,0)
      (width - 1) * 4, // (w-1, 0)
      ((height - 1) * width) * 4, // (0, h-1)
      ((height - 1) * width + (width - 1)) * 4, // (w-1, h-1)
      Math.floor(width / 2) * 4, // top-center
    ];
    let totalR = 0, totalG = 0, totalB = 0;
    cornerIndices.forEach((idx) => {
      totalR += data[idx];
      totalG += data[idx + 1];
      totalB += data[idx + 2];
    });
    bgR = totalR / cornerIndices.length;
    bgG = totalG / cornerIndices.length;
    bgB = totalB / cornerIndices.length;
  }

  const tolerance = (options.tolerance / 100) * 441.67; // max euclidean distance in RGB space is sqrt(255^2*3) = 441.67
  const featherRange = (options.feather / 10) * 40;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Euclidean distance in RGB color space
    const dist = Math.sqrt(
      Math.pow(r - bgR, 2) + Math.pow(g - bgG, 2) + Math.pow(b - bgB, 2)
    );

    if (dist < tolerance) {
      if (dist < tolerance - featherRange || featherRange === 0) {
        data[i + 3] = 0; // Fully transparent
      } else {
        // Smooth feather gradient at boundary
        const alphaFraction = (dist - (tolerance - featherRange)) / featherRange;
        data[i + 3] = Math.min(data[i + 3], Math.round(alphaFraction * 255));
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * Generate Multi-Photo Passport Print Sheet (4x6 inch or A4)
 */
export function generatePassportPrintSheet(
  photoCanvas: HTMLCanvasElement,
  sheetType: "4x6" | "a4" = "4x6",
  photoWidthMm: number = 35,
  photoHeightMm: number = 45
): HTMLCanvasElement {
  const DPI = 300;
  const mmToPx = (mm: number) => Math.round((mm / 25.4) * DPI);

  // Sheet dimensions at 300 DPI
  let sheetWidthPx = sheetType === "4x6" ? 1800 : 2480; // 4x6 inch (6x4 at 300dpi = 1800x1200 or 1200x1800) or A4 (2480x3508)
  let sheetHeightPx = sheetType === "4x6" ? 1200 : 3508;

  // Orient sheet comfortably
  if (sheetType === "4x6" && photoHeightMm > photoWidthMm) {
    sheetWidthPx = 1800;
    sheetHeightPx = 1200;
  }

  const sheetCanvas = document.createElement("canvas");
  sheetCanvas.width = sheetWidthPx;
  sheetCanvas.height = sheetHeightPx;
  const ctx = sheetCanvas.getContext("2d")!;

  // Fill pure white photo paper background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, sheetWidthPx, sheetHeightPx);

  const singleWidthPx = mmToPx(photoWidthMm);
  const singleHeightPx = mmToPx(photoHeightMm);

  // Calculate layout grid
  const marginPx = mmToPx(8);
  const gapPx = mmToPx(3);

  const availableWidth = sheetWidthPx - marginPx * 2;
  const availableHeight = sheetHeightPx - marginPx * 2;

  const cols = Math.floor((availableWidth + gapPx) / (singleWidthPx + gapPx));
  const rows = Math.floor((availableHeight + gapPx) / (singleHeightPx + gapPx));

  const totalGridWidth = cols * singleWidthPx + (cols - 1) * gapPx;
  const totalGridHeight = rows * singleHeightPx + (rows - 1) * gapPx;

  const startX = Math.round((sheetWidthPx - totalGridWidth) / 2);
  const startY = Math.round((sheetHeightPx - totalGridHeight) / 2);

  ctx.strokeStyle = "#CCCCCC";
  ctx.lineWidth = 1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (singleWidthPx + gapPx);
      const y = startY + r * (singleHeightPx + gapPx);

      // Draw photo
      ctx.drawImage(photoCanvas, x, y, singleWidthPx, singleHeightPx);

      // Draw cutting border guideline
      ctx.strokeRect(x - 0.5, y - 0.5, singleWidthPx + 1, singleHeightPx + 1);

      // Small corner crop marks
      const markLen = 8;
      ctx.beginPath();
      // Top-left
      ctx.moveTo(x - 4, y); ctx.lineTo(x - 4 - markLen, y);
      ctx.moveTo(x, y - 4); ctx.lineTo(x, y - 4 - markLen);
      // Top-right
      ctx.moveTo(x + singleWidthPx + 4, y); ctx.lineTo(x + singleWidthPx + 4 + markLen, y);
      ctx.moveTo(x + singleWidthPx, y - 4); ctx.lineTo(x + singleWidthPx, y - 4 - markLen);
      // Bottom-left
      ctx.moveTo(x - 4, y + singleHeightPx); ctx.lineTo(x - 4 - markLen, y + singleHeightPx);
      ctx.moveTo(x, y + singleHeightPx + 4); ctx.lineTo(x, y + singleHeightPx + 4 + markLen);
      // Bottom-right
      ctx.moveTo(x + singleWidthPx + 4, y + singleHeightPx); ctx.lineTo(x + singleWidthPx + 4 + markLen, y + singleHeightPx);
      ctx.moveTo(x + singleWidthPx, y + singleHeightPx + 4); ctx.lineTo(x + singleWidthPx, y + singleHeightPx + 4 + markLen);
      ctx.stroke();
    }
  }

  // Add small header footer note
  ctx.fillStyle = "#888888";
  ctx.font = "14px sans-serif";
  ctx.fillText(
    `Passport Print Sheet (${sheetType.toUpperCase()}) - ${cols * rows} Photos (${photoWidthMm}x${photoHeightMm}mm) @ 300 DPI`,
    startX,
    startY - 12 > 20 ? startY - 12 : 25
  );

  return sheetCanvas;
}

/**
 * Convert an array of image dataURLs to a PDF document using jsPDF
 */
export async function createPdfFromImages(
  images: { dataUrl: string; width: number; height: number; title?: string }[],
  options: {
    pageSize: "a4" | "letter" | "fit" | "a3" | "a5";
    orientation: "p" | "l" | "auto";
    marginMm: number;
    imagesPerPage: 1 | 2 | 4;
  }
): Promise<Blob> {
  const doc = new jsPDF({
    orientation: options.orientation === "l" ? "landscape" : "portrait",
    unit: "mm",
    format: options.pageSize === "fit" ? "a4" : options.pageSize,
  });

  const pageDimensions: Record<string, { w: number; h: number }> = {
    a4: { w: 210, h: 297 },
    letter: { w: 215.9, h: 279.4 },
    a3: { w: 297, h: 420 },
    a5: { w: 148, h: 210 },
  };

  const margin = options.marginMm;

  if (options.imagesPerPage === 1) {
    for (let i = 0; i < images.length; i++) {
      if (i > 0) doc.addPage();

      const imgItem = images[i];
      let pWidth = 210;
      let pHeight = 297;

      if (options.pageSize !== "fit") {
        const standard = pageDimensions[options.pageSize] || { w: 210, h: 297 };
        const isLandscape =
          options.orientation === "l" ||
          (options.orientation === "auto" && imgItem.width > imgItem.height);
        
        pWidth = isLandscape ? standard.h : standard.w;
        pHeight = isLandscape ? standard.w : standard.h;

        if (i > 0) {
          doc.deletePage(doc.getNumberOfPages());
          doc.addPage([pWidth, pHeight], isLandscape ? "landscape" : "portrait");
        } else {
          // Adjust first page orientation if needed
          // @ts-ignore
          doc.internal.pageSize.width = pWidth;
          // @ts-ignore
          doc.internal.pageSize.height = pHeight;
        }
      } else {
        // Fit exact image aspect ratio
        const aspect = imgItem.width / imgItem.height;
        pWidth = 210;
        pHeight = 210 / aspect;
        if (i > 0) {
          doc.deletePage(doc.getNumberOfPages());
          doc.addPage([pWidth, pHeight]);
        }
      }

      const availW = pWidth - margin * 2;
      const availH = pHeight - margin * 2;

      // Maintain aspect ratio
      const imgAspect = imgItem.width / imgItem.height;
      let drawW = availW;
      let drawH = drawW / imgAspect;

      if (drawH > availH) {
        drawH = availH;
        drawW = drawH * imgAspect;
      }

      const posX = margin + (availW - drawW) / 2;
      const posY = margin + (availH - drawH) / 2;

      doc.addImage(imgItem.dataUrl, "JPEG", posX, posY, drawW, drawH, undefined, "FAST");
    }
  } else {
    // 2 or 4 images per page
    const chunk = options.imagesPerPage;
    for (let i = 0; i < images.length; i += chunk) {
      if (i > 0) doc.addPage();
      const pageImages = images.slice(i, i + chunk);
      const pWidth = 210;
      const pHeight = 297;
      const availW = pWidth - margin * 2;
      const availH = pHeight - margin * 2;

      if (chunk === 2) {
        const slotH = availH / 2 - 2;
        pageImages.forEach((imgItem, idx) => {
          const imgAspect = imgItem.width / imgItem.height;
          let dw = availW;
          let dh = dw / imgAspect;
          if (dh > slotH) {
            dh = slotH;
            dw = dh * imgAspect;
          }
          const px = margin + (availW - dw) / 2;
          const py = margin + idx * (slotH + 4) + (slotH - dh) / 2;
          doc.addImage(imgItem.dataUrl, "JPEG", px, py, dw, dh, undefined, "FAST");
        });
      } else if (chunk === 4) {
        const slotW = availW / 2 - 2;
        const slotH = availH / 2 - 2;
        pageImages.forEach((imgItem, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const imgAspect = imgItem.width / imgItem.height;
          let dw = slotW;
          let dh = dw / imgAspect;
          if (dh > slotH) {
            dh = slotH;
            dw = dh * imgAspect;
          }
          const px = margin + col * (slotW + 4) + (slotW - dw) / 2;
          const py = margin + row * (slotH + 4) + (slotH - dh) / 2;
          doc.addImage(imgItem.dataUrl, "JPEG", px, py, dw, dh, undefined, "FAST");
        });
      }
    }
  }

  return doc.output("blob");
}

/**
 * Render all pages of a PDF File to high-DPI canvas images using pdfjs-dist
 */
export async function renderPdfPages(
  pdfBuffer: ArrayBuffer,
  options: {
    scale?: number; // 1.0, 1.5, 2.0, 3.0
    pageRange?: number[]; // [1, 2, 3] or empty for all
    format?: "image/png" | "image/jpeg" | "image/webp";
  }
): Promise<{ pageNumber: number; dataUrl: string; width: number; height: number }[]> {
  const loadingTask = pdfjsLib.getDocument({ data: pdfBuffer });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;
  const scale = options.scale || 1.5;
  const format = options.format || "image/png";

  const targetPages = options.pageRange && options.pageRange.length > 0
    ? options.pageRange.filter((p) => p >= 1 && p <= numPages)
    : Array.from({ length: numPages }, (_, i) => i + 1);

  const results: { pageNumber: number; dataUrl: string; width: number; height: number }[] = [];

  for (const pageNum of targetPages) {
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;

    // @ts-ignore
    await page.render({
      canvasContext: ctx,
      viewport: viewport,
    }).promise;

    const dataUrl = canvas.toDataURL(format, 0.92);
    results.push({
      pageNumber: pageNum,
      dataUrl,
      width: Math.round(viewport.width),
      height: Math.round(viewport.height),
    });
  }

  return results;
}
