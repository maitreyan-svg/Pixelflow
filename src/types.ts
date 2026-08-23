export type ToolId =
  | "resizer"
  | "compressor"
  | "converter"
  | "cropper"
  | "image-to-pdf"
  | "pdf-to-image"
  | "passport-photo"
  | "background-remover"
  | "background-changer"
  | "image-to-text";

export type ToolCategory = "edit" | "pdf" | "ai" | "document";

export interface ToolDefinition {
  id: ToolId;
  name: string;
  shortDesc: string;
  description: string;
  category: "edit" | "pdf" | "ai";
  icon: string;
  isAiPowered?: boolean;
  badge?: string;
  popular?: boolean;
  privacyNotice: string;
  features: string[];
  tags: string[];
}

export type ToolMetadata = ToolDefinition;

export interface ProcessedImage {
  id: string;
  file?: File;
  name: string;
  originalSize: number;
  originalWidth: number;
  originalHeight: number;
  originalType: string;
  dataUrl: string;
  processedDataUrl?: string;
  processedSize?: number;
  processedWidth?: number;
  processedHeight?: number;
  format?: string;
}

export interface PassportCountrySpec {
  country: string;
  flag: string;
  widthMm: number;
  heightMm: number;
  widthInch: number;
  heightInch: number;
  widthPx300Dpi: number;
  heightPx300Dpi: number;
  bgColors: string[];
  headSizePercentage: { min: number; max: number };
  notes: string;
}
