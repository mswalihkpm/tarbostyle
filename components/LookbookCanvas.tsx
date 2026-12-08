"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  useMotionValueEvent,
} from "framer-motion";
import { Category } from "@/lib/types";

export const FRAME_COUNT = 196;

function getFrameUrl(index: number): string {
  const num = String(index + 1).padStart(3, "0");
  return `/sequence/ezgif-frame-${num}.jpg`;
}

// 7 diagonal arc slots matching the lower-right triangle layout
const DIAGONAL_SLOTS = [
  { xPct: 6, yPct: 86, size: 42, opacity: 0.65, featured: false },
  { xPct: 20, yPct: 75, size: 50, opacity: 0.8, featured: false },
  { xPct: 36, yPct: 62, size: 58, opacity: 0.9, featured: false },
  { xPct: 54, yPct: 48, size: 88, opacity: 1, featured: true },
  { xPct: 71, yPct: 35, size: 58, opacity: 0.9, featured: false },
  { xPct: 83, yPct: 23, size: 48, opacity: 0.8, featured: false },
  { xPct: 92, yPct: 12, size: 40, opacity: 0.65, featured: false },
];

export default function LookbookCanvas({
  categories = [],
}: {
  categories?: Category[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>(
    new Array(FRAME_COUNT).fill(null)
  );
  const rafRef = useRef<number | null>(null);
  const currentFrameRef = useRef<number>(0);

  const [scrollOffset, setScrollOffset] = useState<number>(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.0001,
  });

  const scrollHintOpacity = useTransform(smoothProgress, [0, 0.08], [1, 0]);

  const drawFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let img = imagesRef.current[frameIndex];
    if (!img || !img.complete || img.naturalWidth === 0) {
      for (let offset = 1; offset < FRAME_COUNT; offset++) {
        const prev = imagesRef.current[frameIndex - offset];
        if (prev && prev.complete && prev.naturalWidth > 0) {
          img = prev;
          break;
        }
        const next = imagesRef.current[frameIndex + offset];
        if (next && next.complete && next.naturalWidth > 0) {
          img = next;
          break;
        }
      }
    }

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
    ctx.fillStyle = "#121212";
    ctx.fillRect(0, 0, width, height);

    if (!img || !img.complete || img.naturalWidth === 0) return;

    const imgAspect = img.naturalWidth / img.naturalHeight;
    const canvasAspect = width / height;

    let drawWidth: number;
    let drawHeight: number;
    let offsetX: number;
    let offsetY: number;

    const isMobile = width < 768;

    if (canvasAspect > imgAspect) {
      drawWidth = width;
      drawHeight = width / imgAspect;
      offsetX = 0;
      offsetY = (height - drawHeight) * 0.5;
    } else {
      drawHeight = height;
      drawWidth = height * imgAspect;
      const focalX = isMobile ? 0.49 : 0.5;
      const maxOffset = width - drawWidth;
      const desiredOffset = width * 0.5 - drawWidth * focalX;
      offsetX = Math.max(maxOffset, Math.min(0, desiredOffset));
      offsetY = 0;
    }

    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadSingle = (index: number) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (isCancelled) return;
        imagesRef.current[index] = img;
        if (index === currentFrameRef.current || index === 0) {
          requestAnimationFrame(() => {
            if (!isCancelled) drawFrame(currentFrameRef.current);
          });
        }
      };
      img.src = getFrameUrl(index);
    };

    loadSingle(0);
    for (let i = 1; i < FRAME_COUNT; i++) {
      loadSingle(i);
    }

    return () => {
      isCancelled = true;
      imagesRef.current.forEach((img) => {
        if (img) img.onload = null;
      });
      imagesRef.current = new Array(FRAME_COUNT).fill(null);
    };
  }, [drawFrame]);

  useMotionValueEvent(smoothProgress, "change", (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    const frameIndex = Math.min(
      FRAME_COUNT - 1,
      Math.floor(clamped * FRAME_COUNT)
    );

    if (categories.length > 0) {
      const nextStep = Math.floor(clamped * categories.length);
      setScrollOffset((prev) => (prev !== nextStep ? nextStep : prev));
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

  const activeCategoryCount = categories.length;

  return (
    <div ref={containerRef} className="relative h-[500vh] w-full bg-[#121212]">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          className="block h-full w-full"
          aria-label="THE VOTEX MEN interactive lookbook sequence"
        />

        {/* Desktop: Diagonal Scrolling Category Circles (Lower-Right) */}
        {activeCategoryCount > 0 && (
          <div
            aria-label="Shop by Category"
            className="hidden md:block pointer-events-none absolute right-6 bottom-6 w-[480px] lg:w-[540px] h-[320px] lg:h-[360px] z-20"
          >
            {DIAGONAL_SLOTS.map((slot, slotIdx) => {
              const catIdx =
                (scrollOffset + slotIdx) % activeCategoryCount;
              const cat = categories[catIdx];
              if (!cat) return null;

              const href = `/categories?category=${encodeURIComponent(
                cat.slug || cat.id
              )}`;

              return (
                <motion.div
                  key={`slot-${slotIdx}`}
                  layout
                  transition={{ type: "spring", stiffness: 240, damping: 26 }}
                  style={{
                    left: `${slot.xPct}%`,
                    top: `${slot.yPct}%`,
                    opacity: slot.opacity,
                  }}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group"
                >
                  <Link
                    href={href}
                    title={cat.name}
                    className={`relative rounded-full overflow-hidden flex items-center justify-center bg-black/75 backdrop-blur-md transition-transform duration-300 group-hover:scale-110 ${
                      slot.featured
                        ? "border-2 border-white shadow-[0_0_24px_rgba(255,255,255,0.28)]"
                        : "border border-white/50 hover:border-white"
                    }`}
                    style={{
                      width: `${slot.size}px`,
                      height: `${slot.size}px`,
                    }}
                  >
                    {cat.image_url ? (
                      <img
                        src={cat.image_url}
                        alt={cat.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-white">
                        {cat.name.slice(0, 2)}
                      </span>
                    )}
                  </Link>

                  {slot.featured ? (
                    <Link
                      href={href}
                      className="mt-2 px-3 py-1 rounded-full bg-black/80 backdrop-blur-md border border-white/25 text-[11px] font-medium uppercase tracking-[0.16em] text-white whitespace-nowrap shadow-md hover:bg-white hover:text-black transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ) : (
                    <span className="mt-1 px-2 py-0.5 rounded-full bg-black/70 text-[9px] font-medium uppercase tracking-[0.12em] text-white/90 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                      {cat.name}
                    </span>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Mobile: Horizontal Category Circles Strip */}
        {activeCategoryCount > 0 && (
          <div className="md:hidden absolute inset-x-0 bottom-14 z-20 px-4">
            <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar">
              {categories.map((cat, idx) => {
                const isActive = idx === scrollOffset % activeCategoryCount;
                return (
                  <Link
                    key={cat.id}
                    href={`/categories?category=${encodeURIComponent(
                      cat.slug || cat.id
                    )}`}
                    className="shrink-0 flex flex-col items-center gap-1.5"
                  >
                    <div
                      className={`h-12 w-12 rounded-full overflow-hidden flex items-center justify-center bg-black/75 backdrop-blur-md ${
                        isActive
                          ? "border-2 border-white scale-105"
                          : "border border-white/45"
                      }`}
                    >
                      {cat.image_url ? (
                        <img
                          src={cat.image_url}
                          alt={cat.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[10px] font-semibold uppercase text-white">
                          {cat.name.slice(0, 2)}
                        </span>
                      )}
                    </div>
                    <span className="text-[9px] font-medium uppercase tracking-[0.12em] text-white bg-black/65 px-2 py-0.5 rounded-full whitespace-nowrap">
                      {cat.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Scroll to Explore Indicator (fades out by 8%) */}
        <motion.div
          style={{ opacity: scrollHintOpacity }}
          className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 z-20"
        >
          <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-white/80">
            Scroll to Explore
          </span>
          <motion.div
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="h-4 w-[1px] bg-white/60"
          />
        </motion.div>
      </div>
    </div>
  );
}
