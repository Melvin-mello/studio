"use client";

import { useState } from "react";

const STARTS = [
  { title: "White background for listings", bg: "from-stone-100 to-white" },
  { title: "Put your product in a scene", bg: "from-amber-700 to-stone-400" },
  { title: "Add a natural shadow", bg: "from-neutral-100 to-white" },
];

export default function HomeBottomSections({ onPick }: { onPick: () => void }) {
  const [store, setStore] = useState("");
  return (
    <div className="mt-10 space-y-8 pb-10">
      <section>
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-neutral-500">Get started</h2>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {STARTS.map((s) => (
            <button key={s.title} type="button" onClick={onPick} className="text-left">
              <div className={`flex h-28 items-center justify-center rounded-xl border border-neutral-200/80 bg-gradient-to-br ${s.bg}`}>
                <div className="h-14 w-16 rounded-b-xl rounded-t-md border border-stone-300 bg-stone-100 shadow-sm" />
              </div>
              <p className="mt-2 text-xs font-medium text-neutral-900">{s.title}</p>
            </button>
          ))}
        </div>
      </section>

      <p className="text-xs text-neutral-500">
        Looking for more tools? <span className="underline">Browse all free tools</span>
      </p>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200/80 bg-white p-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-neutral-900">Set up your brand in 10 seconds</p>
          <p className="text-xs text-neutral-500">Paste your store link and we will find your logo and colors.</p>
          <input
            value={store}
            onChange={(e) => setStore(e.target.value)}
            placeholder="yourstore.com"
            className="mt-2 w-full rounded-lg border border-neutral-200 px-3 py-1.5 text-sm outline-none placeholder:text-neutral-400"
          />
        </div>
        <button
          type="button"
          disabled
          title="Not available yet"
          className="rounded-lg bg-neutral-300 px-4 py-1.5 text-sm text-white"
        >
          Import
        </button>
      </div>
    </div>
  );
}
