"use client";

import React, { useState } from "react";
import { MessageCircle } from "lucide-react";

interface WhatsAppButtonProps {
  message: string;
  label?: string;
  className?: string;
}

export default function WhatsAppButton({
  message,
  label = "Chat on WhatsApp",
  className = "inline-flex items-center justify-center gap-2 px-5 py-3 bg-black text-white text-xs font-medium uppercase tracking-[0.18em] hover:bg-neutral-800 transition-colors",
}: WhatsAppButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/whatsapp-redirect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await res.json();
      if (data?.url) {
        window.open(data.url, "_blank", "noopener,noreferrer");
      } else {
        alert(data?.error || "WhatsApp support is not configured yet.");
      }
    } catch {
      alert("Unable to open WhatsApp right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className={className}
    >
      <MessageCircle className="w-4 h-4" />
      <span>{loading ? "Opening..." : label}</span>
    </button>
  );
}
