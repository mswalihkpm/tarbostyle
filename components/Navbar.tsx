"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Heart, Menu, X, Search } from "lucide-react";
import { useStore } from "./StoreProvider";

interface NavbarProps {
  transparentOnTop?: boolean;
}

export default function Navbar({ transparentOnTop = false }: NavbarProps) {
  const { cartCount, wishlistCount } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/categories", label: "Categories" },
    { href: "/new-arrivals", label: "New Arrivals" },
    { href: "/track-order", label: "Track Order" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];

  return (
    <header
      className={`${
        transparentOnTop
          ? "fixed top-0 left-0 right-0 z-40 bg-black/55 backdrop-blur-md text-white border-b border-white/10"
          : "sticky top-0 z-40 bg-white/95 backdrop-blur-md text-black border-b border-neutral-200"
      } transition-colors`}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-1.5"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link
            href="/"
            className="text-sm sm:text-base font-semibold tracking-[0.24em] uppercase whitespace-nowrap"
          >
            THE VOTEX MEN
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-7 text-[11px] font-medium uppercase tracking-[0.18em]">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:opacity-65 transition-opacity"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4 sm:gap-5">
          <Link
            href="/categories"
            aria-label="Search products"
            className="p-1 hover:opacity-65 transition-opacity"
          >
            <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
          </Link>

          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="relative p-1 hover:opacity-65 transition-opacity"
          >
            <Heart className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            {wishlistCount > 0 && (
              <span
                className={`absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-semibold flex items-center justify-center ${
                  transparentOnTop
                    ? "bg-white text-black"
                    : "bg-black text-white"
                }`}
              >
                {wishlistCount}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            aria-label="Shopping Cart"
            className="relative p-1 hover:opacity-65 transition-opacity flex items-center gap-1.5"
          >
            <ShoppingBag className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            {cartCount > 0 && (
              <span
                className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-semibold flex items-center justify-center ${
                  transparentOnTop
                    ? "bg-white text-black"
                    : "bg-black text-white"
                }`}
              >
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white text-black h-full flex flex-col justify-between p-6 shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                <span className="text-xs font-semibold tracking-[0.22em] uppercase">
                  THE VOTEX MEN
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className="mt-6 space-y-4">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="block text-sm font-medium uppercase tracking-[0.16em] py-1.5"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/wishlist"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-medium uppercase tracking-[0.16em] py-1.5"
                  >
                    Wishlist ({wishlistCount})
                  </Link>
                </li>
                <li>
                  <Link
                    href="/cart"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-medium uppercase tracking-[0.16em] py-1.5"
                  >
                    Cart ({cartCount})
                  </Link>
                </li>
              </ul>
            </div>

            <div className="border-t border-neutral-200 pt-4 text-[11px] text-neutral-500 uppercase tracking-[0.15em]">
              Cash on Delivery · Kerala
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
