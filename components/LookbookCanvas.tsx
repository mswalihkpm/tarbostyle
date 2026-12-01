"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useMotionValueEvent,
  AnimatePresence,
  MotionValue,
} from "framer-motion";

export const FRAME_COUNT = 224;

interface BeatConfig {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  range: [number, number];
  lookName: string;
  lookItems: string[];
  isFinale?: boolean;
}

const BEATS: BeatConfig[] = [
  {
    id: "beat-a",
    eyebrow: "01 / SMART CASUAL & EVERYDAY LAYERS",
    title: "ONE SILHOUETTE. INFINITE FORM.",
    subtitle: "Effortless transitions from morning espresso to evening plans.",
    range: [0.0, 0.18],
    lookName: "Look 01–02 · Tan Suede & Forest Bomber",
    lookItems: ["Brushed Suede Overshirt", "Crisp Poplin Shirt", "Forest Wool Bomber"],
  },
  {
    id: "beat-b",
    eyebrow: "02 / TAILORED WARMTH & RESORT EASE",
    title: "TEXTURE IN MOTION",
    subtitle:
      "Supple cognac leather, fine-gauge merino turtlenecks, and breathable botanical prints.",
    range: [0.22, 0.45],
    lookName: "Look 03–04 · Cognac Leather & Resort Print",
    lookItems: ["Cognac Calfskin Jacket", "Fine-Gauge Merino Knit", "Botanical Silk Resort Shirt"],
  },
  {
    id: "beat-c",
    eyebrow: "03 / URBAN OUTERWEAR & STREET ESSENTIALS",
    title: "ENGINEERED FOR THE CITY",
    subtitle:
      "Structured wool overcoats, heavyweight fleece, biker leather, and raw denim.",
    range: [0.5, 0.72],
    lookName: "Look 05–07 · Charcoal Overcoat & Raw Denim",
    lookItems: ["Double-Faced Wool Overcoat", "Moto Leather & Heavy Fleece", "Selvedge Denim Jacket"],
  },
  {
    id: "beat-d",
    eyebrow: "04 / BLACK-TIE FINALE",
    title: "THE COMPLETE WARDROBE",
    subtitle: "Eight signature looks. One unified collection.",
    range: [0.78, 0.98],
    lookName: "Look 08 · Midnight Wool Tuxedo",
    lookItems: ["Peak-Lapel Tuxedo Jacket", "Pleated Marcella Shirt", "Silk Grosgrain Bow Tie"],
    isFinale: true,
  },
];

interface BeatOverlayProps {
  beat: BeatConfig;
  progress: MotionValue<number>;
  onExploreClick?: () => void;
  onShopClick?: (beat: BeatConfig) => void;
}

function BeatOverlay({
  beat,
  progress,
  onExploreClick,
  onShopClick,
}: BeatOverlayProps) {
  const [start, end] = beat.range;
  const fade = Math.min(0.03, (end - start) * 0.15);

  const opacity = useTransform(
    progress,
    [start, start + fade, end - fade, end],
    [0, 1, 1, 0]
  );

  const y = useTransform(
    progress,
    [start, start + fade, end - fade, end],
    [24, 0, 0, -24]
  );

  // Disable pointer events when invisible so hidden CTAs never block clicks
  const [isInteractive, setIsInteractive] = useState(false);

  useMotionValueEvent(progress, "change", (latest) => {
    const active = latest >= start && latest <= end;
    setIsInteractive((prev) => (prev !== active ? active : prev));
  });

  return (
    <motion.div
      style={{ opacity, y }}
      className={`absolute inset-x-6 bottom-12 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:left-[38%] md:right-[15%] lg:left-[40%] lg:right-[18%] max-w-2xl transition-none ${
        isInteractive ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      <div className="rounded-sm bg-[#EBEAE6]/80 backdrop-blur-md p-5 md:p-0 md:bg-transparent md:backdrop-blur-none">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-neutral-600 mb-3 md:mb-4">
          {beat.eyebrow}
        </p>

        <h2 className="text-4xl sm:text-5xl md:text-7xl font-medium tracking-tight text-neutral-900 leading-[0.98] mb-4 md:mb-5">
          {beat.title}
        </h2>

        <p className="text-sm sm:text-base md:text-lg text-neutral-600 max-w-lg leading-relaxed">
          {beat.subtitle}
        </p>

        {beat.isFinale && (
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreClick}
              className="px-7 py-3.5 bg-neutral-900 text-[#EBEAE6] text-xs font-medium uppercase tracking-[0.18em] hover:bg-neutral-800 transition-colors duration-200"
            >
              Explore the Lookbook
            </button>
            <button
              type="button"
              onClick={() => onShopClick?.(beat)}
              className="px-5 py-3.5 text-neutral-900 text-xs font-medium uppercase tracking-[0.18em] underline underline-offset-8 decoration-neutral-900/40 hover:decoration-neutral-900 transition-colors duration-200"
            >
              Shop Featured Pieces
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

interface LookbookCanvasProps {
  onSelectLook?: (beat: BeatConfig) => void;
  onExploreCollection?: () => void;
}

export default function LookbookCanvas({
  onSelectLook,
  onExploreCollection,
}: LookbookCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const rafRef = useRef<number | null>(null);
  const currentFrameRef = useRef<number>(0);

  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [activeBeatIndex, setActiveBeatIndex] = useState<number>(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.0001,
  });

  // Scroll-to-explore indicator fades out smoothly by 8%
  const scrollHintOpacity = useTransform(smoothProgress, [0, 0.08], [1, 0]);

  const drawFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const img = imagesRef.current[frameIndex];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));

    const targetWidth = Math.floor(width * dpr);
    const targetHeight = Math.floor(height * dpr);

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fill studio background seamlessly
    ctx.fillStyle = "#EBEAE6";
    ctx.fillRect(0, 0, width, height);

    const imgAspect = img.naturalWidth / img.naturalHeight;
    const canvasAspect = width / height;

    let drawWidth: number;
    let drawHeight: number;
    let offsetX: number;
    let offsetY: number;

    const isMobile = width < 768;

    if (canvasAspect > imgAspect) {
      // Viewport is wider than image: scale to width (cover)
      drawWidth = width;
      drawHeight = width / imgAspect;
      offsetX = 0;
      offsetY = (height - drawHeight) * 0.5;
    } else {
      // Viewport is taller/narrower than image: scale to height (cover)
      drawHeight = height;
      drawWidth = height * imgAspect;

      // On mobile, shift horizontal focal point left-center (0.22) so the model stays framed
      // On desktop, keep centered (0.5) to preserve full studio + clothing rack composition
      const focalX = isMobile ? 0.22 : 0.5;
      const maxOffset = width - drawWidth; // negative value
      const desiredOffset = width * 0.5 - drawWidth * focalX;
      offsetX = Math.max(maxOffset, Math.min(0, desiredOffset));
      offsetY = 0;
    }

    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  }, []);

  // Preload all WebP frames into memory
  useEffect(() => {
    let isCancelled = false;
    const loadedImages: HTMLImageElement[] = new Array(FRAME_COUNT);
    let loadedCount = 0;

    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.decoding = "async";

      const handleComplete = () => {
        if (isCancelled) return;
        loadedCount += 1;
        const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
        setLoadProgress(pct);

        if (loadedCount === FRAME_COUNT) {
          imagesRef.current = loadedImages;
          setIsLoaded(true);
          requestAnimationFrame(() => {
            if (!isCancelled) {
              drawFrame(currentFrameRef.current);
            }
          });
        }
      };

      img.onload = handleComplete;
      img.onerror = handleComplete;
      img.src = `/sequence/frame_${i}.webp`;
      loadedImages[i] = img;
    }

    return () => {
      isCancelled = true;
      loadedImages.forEach((img) => {
        img.onload = null;
        img.onerror = null;
      });
      imagesRef.current = [];
    };
  }, [drawFrame]);

  // Scrub canvas frames on scroll
  useMotionValueEvent(smoothProgress, "change", (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    const frameIndex = Math.min(
      FRAME_COUNT - 1,
      Math.floor(clamped * FRAME_COUNT)
    );

    // Update active beat for the "Shop This Look" pill
    const beatIdx = BEATS.findIndex(
      (b) => clamped >= b.range[0] && clamped <= b.range[1]
    );
    if (beatIdx !== -1 && beatIdx !== activeBeatIndex) {
      setActiveBeatIndex(beatIdx);
    }

    if (frameIndex !== currentFrameRef.current) {
      currentFrameRef.current = frameIndex;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(() => {
        drawFrame(frameIndex);
      });
    }
  });

  // Handle viewport resize & cleanup
  useEffect(() => {
    const handleResize = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(() => {
        drawFrame(currentFrameRef.current);
      });
    };

    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [drawFrame]);

  const activeBeat = BEATS[activeBeatIndex] ?? BEATS[0];

  return (
    <>
      {/* Minimalist Editorial Preloader Gate */}
      <AnimatePresence>
        {!isLoaded && (
          <motion.div
            key="preloader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#EBEAE6] text-[#141414]"
          >
            <div className="w-64 sm:w-80 flex flex-col items-center">
              <span className="text-[11px] font-medium uppercase tracking-[0.28em] text-neutral-600 mb-6">
                ATELIER · LOOKBOOK
              </span>
              <div className="w-full h-[1px] bg-neutral-900/15 overflow-hidden relative">
                <div
                  className="h-full bg-neutral-900 transition-all duration-150 ease-out"
                  style={{ width: `${loadProgress}%` }}
                />
              </div>
              <div className="w-full flex items-center justify-between mt-3 text-[11px] font-medium tracking-[0.18em] text-neutral-600 tabular-nums">
                <span>LOADING SEQUENCE</span>
                <span>{loadProgress}%</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 500vh Scrollytelling Wrapper */}
      <div
        ref={containerRef}
        className="relative h-[500vh] w-full bg-[#EBEAE6]"
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            className="block h-full w-full"
            aria-label="ATELIER menswear lookbook interactive sequence"
          />

          {/* Editorial Scrollytelling Beats */}
          {BEATS.map((beat) => (
            <BeatOverlay
              key={beat.id}
              beat={beat}
              progress={smoothProgress}
              onExploreClick={onExploreCollection}
              onShopClick={onSelectLook}
            />
          ))}

          {/* Interactive "Shop This Look" Pill near the clothing rack on the right */}
          <div className="hidden lg:flex absolute right-8 bottom-10 z-20">
            <button
              type="button"
              onClick={() => onSelectLook?.(activeBeat)}
              className="group flex items-center gap-3 rounded-full bg-[#EBEAE6]/90 backdrop-blur-md border border-neutral-900/15 px-4 py-2.5 text-left shadow-sm hover:bg-neutral-900 hover:text-[#EBEAE6] transition-colors duration-200"
            >
              <span className="h-2 w-2 rounded-full bg-neutral-900 group-hover:bg-[#EBEAE6] transition-colors" />
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-[0.2em] text-neutral-600 group-hover:text-[#EBEAE6]/75">
                  Shop This Look
                </span>
                <span className="text-xs font-medium tracking-tight">
                  {activeBeat.lookName}
                </span>
              </div>
            </button>
          </div>

          {/* Scroll to Explore Indicator (fades out by 8%) */}
          <motion.div
            style={{ opacity: scrollHintOpacity }}
            className="pointer-events-none absolute bottom-7 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-20"
          >
            <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-neutral-900/80">
              Scroll to Explore
            </span>
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              className="h-5 w-[1px] bg-neutral-900/60"
            />
          </motion.div>
        </div>
      </div>
    </>
  );
}
