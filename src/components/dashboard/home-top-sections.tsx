"use client";

import { useState } from "react";

const SUGGESTIONS = ["Remove person", "Instagram Story", "Upscale 4x", "Extend background"];
const TOOLS = ["Generate images", "Resize a photo", "Remove background", "Upscale", "Expand a photo"];

export default function HomeTopSections({ onPick }: { onPick: () => void }) {
  const [prompt, setPrompt] = useState("");
  return (
    <div className="mt-6 space-y-6">
      <div className="flex items-center gap-3 rounded-xl border border-neutral-200/80 bg-white p-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-600">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-neutral-900">Brand kit</p>
          <p className="truncate text-xs text-neutral-500">Your logo and colors, ready on every product photo</p>
        </div>
        <span className="text-neutral-400">&#8599;</span>
      </div>

      <div className="mx-auto max-w-xl rounded-2xl border border-neutral-200 bg-white p-3 shadow-sm">
        <input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Put on a beach at sunset"
          className="w-full bg-transparent px-1 py-1 text-sm text-neutral-900 outline-none placeholder:text-neutral-400"
        />
        <div className="mt-2 flex items-center justify-between">
          <button
            type="button"
            onClick={onPick}
            className="rounded-full border border-neutral-200 px-3 py-1 text-xs text-neutral-700 hover:bg-neutral-50"
          >
            + Upload a photo
          </button>
          <button
            type="button"
            onClick={onPick}
            aria-label="Send"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-200 text-neutral-600"
          >
            &#8593;
          </button>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" onClick={onPick} className="text-xs text-neutral-500 hover:text-neutral-900">
            {s}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {TOOLS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={onPick}
            className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-700 hover:bg-neutral-50"
          >
            {t}
          </button>
        ))}
        <button
          type="button"
          onClick={onPick}
          className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-700 hover:bg-neutral-50"
        >
          See all tools
        </button>
      </div>
    </div>
  );
}
