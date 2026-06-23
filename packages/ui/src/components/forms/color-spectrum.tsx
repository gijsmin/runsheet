"use client";

import * as React from "react";
import { hexToHsv, hsvToHex, normalizeHex } from "../../lib/color";
import { cn } from "../../lib/utils";
import { Input } from "../ui/input";

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

type Hsv = [number, number, number];

type ColorSpectrumProps = {
  value: string;
  onChange: (hex: string) => void;
  ariaLabel?: string;
  className?: string;
};

/**
 * Draggable HSV colour picker: a saturation/value area + a hue slider + an
 * editable hex field. Drag (pointer), arrow-key the area/slider, or type a hex.
 * Keeps internal HSV so dragging through black/grey doesn't lose the hue. Emits
 * uppercase `#RRGGBB` only (no alpha). v2.5 §6 (forms).
 */
export const ColorSpectrum = ({
  value,
  onChange,
  ariaLabel = "Color",
  className,
}: ColorSpectrumProps) => {
  const [hsv, setHsv] = React.useState<Hsv>(() => hexToHsv(value));
  const [hexDraft, setHexDraft] = React.useState(value);
  const areaRef = React.useRef<HTMLDivElement>(null);
  const hueRef = React.useRef<HTMLDivElement>(null);

  // Re-sync from the value prop only when it changes externally — i.e. the hex it
  // represents differs from the one our current HSV emits (so our own drags, whose
  // emitted hex already matches, never clobber the live HSV).
  React.useEffect(() => {
    setHexDraft(value);
    setHsv((current) =>
      hsvToHex(current[0], current[1], current[2]).toLowerCase() ===
      value.toLowerCase()
        ? current
        : hexToHsv(value),
    );
  }, [value]);

  const applyHsv = (next: Hsv) => {
    setHsv(next);
    onChange(hsvToHex(next[0], next[1], next[2]));
  };

  const applyHex = (hex: string) => {
    setHsv(hexToHsv(hex));
    onChange(hex);
  };

  const commitDraft = () => {
    const next = normalizeHex(hexDraft);
    if (next) applyHex(next);
    else setHexDraft(value);
  };

  const [h, s, v] = hsv;
  const hueHex = hsvToHex(h, 1, 1);
  const swatchHex = hsvToHex(h, s, v);

  const pointSaturationValue = (event: React.PointerEvent) => {
    const rect = areaRef.current?.getBoundingClientRect();
    if (!rect) return;
    applyHsv([
      h,
      clamp01((event.clientX - rect.left) / rect.width),
      clamp01(1 - (event.clientY - rect.top) / rect.height),
    ]);
  };

  const pointHue = (event: React.PointerEvent) => {
    const rect = hueRef.current?.getBoundingClientRect();
    if (!rect) return;
    applyHsv([clamp01((event.clientX - rect.left) / rect.width) * 360, s, v]);
  };

  return (
    <div className={cn("flex w-56 flex-col gap-2", className)}>
      <div
        ref={areaRef}
        role="slider"
        tabIndex={0}
        aria-label={`${ariaLabel} saturation and brightness`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(s * 100)}
        aria-valuetext={swatchHex}
        className="relative h-32 w-full cursor-crosshair touch-none rounded-md border border-border-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        style={{
          backgroundColor: hueHex,
          backgroundImage:
            "linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0))",
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pointSaturationValue(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons === 1) pointSaturationValue(event);
        }}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 0.1 : 0.02;
          if (event.key === "ArrowRight") applyHsv([h, clamp01(s + step), v]);
          else if (event.key === "ArrowLeft")
            applyHsv([h, clamp01(s - step), v]);
          else if (event.key === "ArrowUp") applyHsv([h, s, clamp01(v + step)]);
          else if (event.key === "ArrowDown")
            applyHsv([h, s, clamp01(v - step)]);
          else return;
          event.preventDefault();
        }}
      >
        <span
          className="-translate-x-1/2 -translate-y-1/2 pointer-events-none absolute size-3 rounded-full border-2 border-white ring-1 ring-black/30"
          style={{
            left: `${s * 100}%`,
            top: `${(1 - v) * 100}%`,
            backgroundColor: swatchHex,
          }}
        />
      </div>

      <div
        ref={hueRef}
        role="slider"
        tabIndex={0}
        aria-label={`${ariaLabel} hue`}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(h)}
        className="relative h-3 w-full cursor-ew-resize touch-none rounded-full border border-border-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        style={{
          backgroundImage:
            "linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)",
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          pointHue(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons === 1) pointHue(event);
        }}
        onKeyDown={(event) => {
          const step = event.shiftKey ? 15 : 3;
          if (event.key === "ArrowRight") applyHsv([(h + step) % 360, s, v]);
          else if (event.key === "ArrowLeft")
            applyHsv([(h - step + 360) % 360, s, v]);
          else return;
          event.preventDefault();
        }}
      >
        <span
          className="-translate-x-1/2 -translate-y-1/2 pointer-events-none absolute top-1/2 size-4 rounded-full border-2 border-white ring-1 ring-black/30"
          style={{ left: `${(h / 360) * 100}%`, backgroundColor: hueHex }}
        />
      </div>

      <Input
        aria-label={`${ariaLabel} hex value`}
        value={hexDraft}
        spellCheck={false}
        className="h-8 font-mono text-xs uppercase"
        onChange={(event) => setHexDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commitDraft();
          }
        }}
      />
    </div>
  );
};
