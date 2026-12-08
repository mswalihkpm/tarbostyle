"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
      } else {
        router.push("/admin");
      }
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm border border-neutral-800 bg-neutral-950 p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-neutral-400">
          THE VOTEX MEN
        </p>
        <h1 className="mt-2 text-2xl font-medium tracking-tight">
          Admin Sign In
        </h1>

        <form onSubmit={handleLogin} className="mt-7 space-y-4">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-neutral-400 mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-black border border-neutral-700 text-sm text-white focus:border-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-neutral-400 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-black border border-neutral-700 text-sm text-white focus:border-white outline-none"
            />
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-white text-black text-xs font-semibold uppercase tracking-[0.18em] hover:bg-neutral-200 disabled:opacity-50 transition-colors"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-neutral-800 text-center">
          <Link
            href="/"
            className="text-[11px] uppercase tracking-[0.16em] text-neutral-400 hover:text-white"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
