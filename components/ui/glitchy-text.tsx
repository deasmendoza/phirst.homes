"use client";

import * as React from "react";

// Big text with the same fuzzy, glitching look as the "404" (components/ui/glitchy-404-1.tsx):
// every line of pixels is nudged sideways by a small random amount, and now and then a band
// jumps further. The text is drawn on a canvas in the site font, wraps to the width it is given,
// and stays still for people who ask their device for less motion.

interface GlitchyTextProps {
  /** One string per line; a line that does not fit is wrapped at a space. */
  lines: string[];
  color?: string;
  /** Font size in CSS pixels at full width; smaller screens scale it down. */
  size?: number;
  weight?: number;
  /** How strong the sideways fuzz is (0 to 1). */
  intensity?: number;
  className?: string;
}

const FONT_FAMILY = '"Montserrat", "Segoe UI", system-ui, -apple-system, Arial, sans-serif';

export function GlitchyText({ lines, color = "#fff", size = 72, weight = 800, intensity = 0.4, className }: GlitchyTextProps) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const text = lines.join("\n");

  React.useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    let cancelled = false;
    let off: HTMLCanvasElement | null = null;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let amp = 18;
    const margin = 24; // room on each side for the pixels that jump sideways
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Draws the text, wrapped, onto an offscreen canvas the width of the box.
    const layout = () => {
      const boxW = wrap.clientWidth;
      if (!boxW) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const fontPx = Math.max(34, Math.min(size, boxW / 12));
      amp = fontPx * 0.25; // the fuzz grows with the text, so small text stays readable
      const font = `${weight} ${fontPx}px ${FONT_FAMILY}`;
      const measure = document.createElement("canvas").getContext("2d")!;
      measure.font = font;
      const maxW = boxW - margin * 2;
      const rows: string[] = [];
      for (const line of text.split("\n")) {
        let row = "";
        for (const word of line.split(" ")) {
          const next = row ? `${row} ${word}` : word;
          if (row && measure.measureText(next).width > maxW) {
            rows.push(row);
            row = word;
          } else row = next;
        }
        rows.push(row);
      }
      const lineH = Math.round(fontPx * 1.12);
      w = boxW;
      h = rows.length * lineH + Math.round(fontPx * 0.35);
      off = document.createElement("canvas");
      off.width = Math.round(w * dpr);
      off.height = Math.round(h * dpr);
      const o = off.getContext("2d")!;
      o.scale(dpr, dpr);
      o.font = font;
      o.fillStyle = color;
      o.textAlign = "center";
      o.textBaseline = "top";
      rows.forEach((r, i) => o.fillText(r, w / 2, i * lineH + fontPx * 0.12));
      canvas.width = off.width;
      canvas.height = off.height;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    // One frame: copy the text strip by strip, each strip shifted a little.
    let band = { from: 0, to: 0, dx: 0, left: 0 };
    const draw = (fuzz: number) => {
      if (!off) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (band.left <= 0 && Math.random() < 0.04) {
        const from = Math.random() * off.height;
        band = { from, to: from + off.height * (0.05 + Math.random() * 0.12), dx: (Math.random() - 0.5) * amp * 1.4 * dpr, left: 3 + Math.floor(Math.random() * 6) };
      }
      band.left--;
      const step = Math.max(1, Math.round(dpr));
      for (let y = 0; y < off.height; y += step) {
        let dx = Math.floor(fuzz * (Math.random() - 0.5) * amp * dpr);
        if (band.left > 0 && y >= band.from && y <= band.to) dx += band.dx;
        ctx.drawImage(off, 0, y, off.width, step, dx, y, off.width, step);
      }
    };

    const run = () => {
      if (cancelled) return;
      draw(intensity);
      frame = requestAnimationFrame(run);
    };

    const start = async () => {
      // Wait for the site font, so the canvas does not draw in a fallback font.
      try {
        await document.fonts.load(`${weight} ${size}px Montserrat`);
      } catch {
        /* draw with whatever font there is */
      }
      if (cancelled) return;
      layout();
      if (still) draw(0);
      else run();
    };
    start();

    const ro = new ResizeObserver(() => {
      layout();
      if (still) draw(0);
    });
    ro.observe(wrap);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [text, color, size, weight, intensity]);

  return (
    <div ref={wrapRef} className={className}>
      <canvas ref={canvasRef} className="mx-auto block" aria-hidden="true" />
      <span className="sr-only">{lines.join(" ")}</span>
    </div>
  );
}
