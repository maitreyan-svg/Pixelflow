import React, { useState, useRef, useCallback } from "react";
import { MoveHorizontal } from "lucide-react";

interface CompareSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  className?: string;
}

export const CompareSlider: React.FC<CompareSliderProps> = ({
  beforeUrl,
  afterUrl,
  beforeLabel = "Original",
  afterLabel = "Modified",
  className = "",
}) => {
  const [sliderPosition, setSliderPosition] = useState(50); // percentage 0 - 100
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const position = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(position);
  }, []);

  const handleMouseDown = () => setIsDragging(true);
  const handleMouseUp = () => setIsDragging(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) handleMove(e.clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches[0]) handleMove(e.touches[0].clientX);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchMove={handleTouchMove}
      className={`relative select-none overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 shadow-md ${className}`}
      style={{ minHeight: "260px" }}
    >
      {/* After image (background layer) */}
      <img
        src={afterUrl}
        alt={afterLabel}
        className="w-full h-full object-contain max-h-[480px] mx-auto block"
      />

      {/* Before image (clipped overlay) */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ width: `${sliderPosition}%` }}
      >
        <img
          src={beforeUrl}
          alt={beforeLabel}
          className="absolute top-0 left-0 max-h-[480px] w-auto h-full object-contain"
          style={{
            minWidth: containerRef.current?.clientWidth
              ? `${containerRef.current.clientWidth}px`
              : "100%",
          }}
        />
      </div>

      {/* Divider Bar and Handle */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg cursor-ew-resize flex items-center justify-center pointer-events-auto z-10"
        style={{ left: `${sliderPosition}%` }}
        onMouseDown={handleMouseDown}
        onTouchStart={() => setIsDragging(true)}
      >
        <div className="w-8 h-8 -ml-3.5 rounded-full bg-white text-slate-700 shadow-xl border border-slate-300 flex items-center justify-center hover:scale-110 active:scale-95 transition-transform cursor-grab active:cursor-grabbing">
          <MoveHorizontal className="w-4 h-4" />
        </div>
      </div>

      {/* Badges */}
      <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-md text-white text-xs font-semibold px-2.5 py-1 rounded-lg border border-white/20 pointer-events-none">
        {beforeLabel}
      </div>
      <div className="absolute top-3 right-3 bg-indigo-600/90 backdrop-blur-md text-white text-xs font-semibold px-2.5 py-1 rounded-lg border border-white/20 pointer-events-none">
        {afterLabel}
      </div>
    </div>
  );
};
