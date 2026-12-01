"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LookbookCanvas from "@/components/LookbookCanvas";

interface SelectedLook {
  lookName: string;
  lookItems: string[];
  eyebrow: string;
}

export default function Home() {
  const [selectedLook, setSelectedLook] = useState<SelectedLook | null>(null);
  const [bagCount, setBagCount] = useState<number>(0);
  const [addedItem, setAddedItem] = useState<string | null>(null);

  const handleAddPiece = (item: string) => {
    setBagCount((c) => c + 1);
    setAddedItem(item);
    setTimeout(() => setAddedItem(null), 1600);
  };

  const handleExploreCollection = () => {
    setSelectedLook({
      eyebrow: "AW26 · COMPLETE COLLECTION",
      lookName: "All Eight Signature Looks",
      lookItems: [
        "Look 01 · Brushed Tan Suede Overshirt",
        "Look 02 · Forest Wool Bomber & Cap",
        "Look 03 · Cognac Calfskin Jacket & Merino Knit",
        "Look 04 · Botanical Silk Resort Shirt",
        "Look 05 · Double-Faced Charcoal Overcoat",
        "Look 06 · Biker Leather & Heavyweight Fleece",
        "Look 07 · Raw Selvedge Denim Jacket",
        "Look 08 · Midnight Wool Peak-Lapel Tuxedo",
      ],
    });
  };

  return (
    <main className="relative min-h-screen bg-[#EBEAE6] text-[#141414]">
      {/* Sticky Minimalist Editorial Header */}
      <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-6 sm:px-10 py-5 pointer-events-none">
        <a
          href="#"
          className="pointer-events-auto text-sm sm:text-base font-medium tracking-[0.26em] uppercase text-neutral-900"
        >
          ATELIER
        </a>

        <nav className="pointer-events-auto flex items-center gap-6 sm:gap-8 text-[11px] font-medium uppercase tracking-[0.2em] text-neutral-900">
          <button
            type="button"
            onClick={handleExploreCollection}
            className="hover:text-neutral-600 transition-colors"
          >
            Collection
          </button>
          <button
            type="button"
            onClick={() =>
              setSelectedLook({
                eyebrow: "ATELIER · SHOPPING BAG",
                lookName:
                  bagCount === 0
                    ? "Your Bag is Empty"
                    : `${bagCount} Piece${bagCount > 1 ? "s" : ""} Selected`,
                lookItems: [
                  "Complimentary Express Courier",
                  "Garment Bag & Cedar Hanger Included",
                ],
              })
            }
            className="hover:text-neutral-600 transition-colors tabular-nums"
          >
            Bag ({bagCount})
          </button>
        </nav>
      </header>

      {/* Scroll-Linked Lookbook Canvas */}
      <LookbookCanvas
        onSelectLook={(beat) =>
          setSelectedLook({
            eyebrow: beat.eyebrow,
            lookName: beat.lookName,
            lookItems: beat.lookItems,
          })
        }
        onExploreCollection={handleExploreCollection}
      />

      {/* Minimalist Slide-Over Lookbook Drawer */}
      <AnimatePresence>
        {selectedLook && (
          <>
            <motion.div
              key="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedLook(null)}
              className="fixed inset-0 z-40 bg-neutral-900/20 backdrop-blur-[2px]"
            />
            <motion.aside
              key="drawer-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-[#EBEAE6] border-l border-neutral-900/15 p-8 flex flex-col justify-between shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between border-b border-neutral-900/10 pb-5">
                  <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-neutral-600">
                    {selectedLook.eyebrow}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedLook(null)}
                    className="text-[11px] uppercase tracking-[0.2em] text-neutral-900 hover:text-neutral-600"
                  >
                    Close
                  </button>
                </div>

                <h3 className="mt-7 text-2xl font-medium tracking-tight text-neutral-900">
                  {selectedLook.lookName}
                </h3>

                <ul className="mt-6 divide-y divide-neutral-900/10">
                  {selectedLook.lookItems.map((item) => (
                    <li
                      key={item}
                      className="py-4 flex items-center justify-between gap-4"
                    >
                      <span className="text-sm text-neutral-900">{item}</span>
                      <button
                        type="button"
                        onClick={() => handleAddPiece(item)}
                        className="shrink-0 px-3.5 py-1.5 bg-neutral-900 text-[#EBEAE6] text-[10px] font-medium uppercase tracking-[0.18em] hover:bg-neutral-800 transition-colors"
                      >
                        {addedItem === item ? "Added" : "Add"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-neutral-900/10 pt-5 flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-neutral-600">
                <span>ATELIER STUDIO</span>
                <span>AW26 EDITION</span>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </main>
  );
}
