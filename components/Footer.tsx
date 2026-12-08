import React from "react";
import Link from "next/link";
import { PublicSettings } from "@/lib/types";
import WhatsAppButton from "./WhatsAppButton";

export default function Footer({ settings }: { settings: PublicSettings }) {
  return (
    <footer className="bg-black text-white border-t border-neutral-800">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-1">
          <h3 className="text-sm font-semibold tracking-[0.24em] uppercase">
            {settings.store_name}
          </h3>
          <p className="mt-4 text-xs text-neutral-400 leading-relaxed">
            {settings.brand_description}
          </p>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-400 mb-4">
            Shop
          </h4>
          <ul className="space-y-2.5 text-xs text-neutral-300">
            <li>
              <Link href="/new-arrivals" className="hover:text-white">
                New Arrivals
              </Link>
            </li>
            <li>
              <Link href="/categories" className="hover:text-white">
                All Categories
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-white">
                Wishlist
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-white">
                Shopping Cart
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-400 mb-4">
            Customer Care
          </h4>
          <ul className="space-y-2.5 text-xs text-neutral-300">
            <li>
              <Link href="/track-order" className="hover:text-white">
                Track &amp; Cancel Order
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-white">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white">
                Contact Us
              </Link>
            </li>
            <li>
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white"
              >
                Instagram
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-400 mb-4">
            Flagship Studio
          </h4>
          <p className="text-xs text-neutral-300 leading-relaxed">
            {settings.store_address}
          </p>
          <p className="mt-2 text-xs text-neutral-400">{settings.opening_hours}</p>
          <div className="mt-4">
            <WhatsAppButton
              message="Hello THE VOTEX MEN, I have a question regarding your collection."
              label="WhatsApp Support"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-black text-[11px] font-medium uppercase tracking-[0.18em] hover:bg-neutral-200 transition-colors"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-neutral-800">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-neutral-500">
          <span>
            © {new Date().getFullYear()} {settings.store_name}. All rights reserved.
          </span>
          <span>Cash on Delivery Across Kerala · Store Pickup Available</span>
        </div>
      </div>
    </footer>
  );
}
