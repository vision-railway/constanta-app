"use client";

import { useEffect, useRef, useState } from "react";
import { Latex } from "@/components/math";

export function FitLatex({
  latex,
  display = false,
  className,
  frameClassName = "h-24 w-full",
}: {
  latex: string;
  display?: boolean;
  className?: string;
  frameClassName?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const frame = frameRef.current;
    const content = contentRef.current;
    if (!frame || !content) return;

    function update() {
      if (!frame || !content) return;
      const width = content.offsetWidth;
      const height = content.offsetHeight;
      if (!width || !height) return;
      const next = Math.min(
        1,
        frame.clientWidth / width,
        frame.clientHeight / height,
      );
      setScale((current) =>
        Math.abs(current - next) < 0.001 ? current : next,
      );
    }

    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={frameRef}
      className={`relative min-w-0 overflow-hidden ${frameClassName}`}
    >
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          ref={contentRef}
          className="w-max shrink-0 origin-center"
          style={{ transform: `scale(${scale})` }}
        >
          <Latex latex={latex} display={display} className={className} />
        </div>
      </div>
    </div>
  );
}
