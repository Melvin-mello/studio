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

    </div>
  );
}
