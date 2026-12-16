"use client";

import { useState } from "react";

const TEMPLATES = [
  { name: "Amazon main image", size: "2000×2000", bg: "from-stone-100 to-white" },
  { name: "Etsy warm cream", size: "2700×2025", bg: "from-amber-50 to-orange-50" },
  { name: "Shopify studio", size: "2048×2048", bg: "from-neutral-200 to-neutral-50" },
  { name: "White studio", size: "2000×2000", bg: "from-white to-neutral-100" },
  { name: "Golden hour", size: "1080×1350", bg: "from-orange-300 to-amber-100" },
  { name: "Instagram portrait", size: "1080×1350", bg: "from-stone-100 to-neutral-50" },
  { name: "Clean Story", size: "1080×1920", bg: "from-neutral-100 to-white" },
  { name: "Poshmark cover shot", size: "1200×1600", bg: "from-amber-50 to-stone-100" },
];

const TABS = ["Product photos", "Clothing", "Edit & fix", "Resize & convert", "Creative"];

const EXPLORE = [
  { title: "Background remover", sub: "Clean cutout in seconds" },
  { title: "Product shadows", sub: "Soft, hard or floating" },
  { title: "Product staging", sub: "Place it in a styled set" },
  { title: "Product video", sub: "A photo in, a vertical video out" },
  { title: "AI scenes", sub: "Marble, wood, studio and beach" },
  { title: "Marketplace-ready", sub: "Amazon, Etsy, eBay and more" },
  { title: "Batch editor", sub: "Your whole catalog at once" },
  { title: "Marketplace sizes", sub: "Listing sizes in one click" },
  { title: "Compressor", sub: "Faster pages, same look" },
];

function Item() {
  return <div className="h-1/2 w-1/3 rounded-b-xl rounded-t-md border border-stone-300 bg-stone-100 shadow-sm" />;
}

export default function HomeMiddleSections({ onPick }: { onPick: () => void }) {
  const [tab, setTab] = useState(TABS[0]);
  return (
    <div className="mt-10 space-y-10">
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-neutral-500">Start from a template</h2>
          <button type="button" onClick={onPick} className="text-xs text-neutral-500 hover:text-neutral-900">Open editor</button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {TEMPLATES.map((t) => (
            <div key={t.name}>
              <button
                type="button"
                onClick={onPick}
                className={`flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-neutral-200/80 bg-gradient-to-br ${t.bg}`}
              >
                <Item />
              </button>
              <p className="mt-2 text-sm font-medium text-neutral-900">{t.name}</p>
              <p className="text-xs text-neutral-500">{t.size}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-neutral-500">Explore what you can do</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={
                t === tab
                  ? "rounded-full bg-neutral-900 px-3 py-1.5 text-xs text-white"
                  : "rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-700"
              }
            >
              {t}
            </button>
          ))}
        </div>
        {tab === TABS[0] ? (
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
            {EXPLORE.map((e) => (
              <div key={e.title}>
                <button
                  type="button"
                  onClick={onPick}
                  className="relative flex h-32 w-full overflow-hidden rounded-xl border border-neutral-200/80 bg-neutral-50"
                >
                  <span className="absolute left-2 top-2 text-[9px] font-semibold tracking-wider text-neutral-500">BEFORE</span>
                  <span className="absolute right-2 top-2 text-[9px] font-semibold tracking-wider text-neutral-500">AFTER</span>
                  <div className="flex w-1/2 items-center justify-center bg-neutral-100"><Item /></div>
                  <div className="flex w-1/2 items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100"><Item /></div>
                </button>
                <p className="mt-2 text-sm font-medium text-neutral-900">{e.title}</p>
                <p className="text-xs text-neutral-500">{e.sub}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-neutral-500">More tools in this group are coming soon.</p>
        )}
      </section>
    </div>
  );
}
