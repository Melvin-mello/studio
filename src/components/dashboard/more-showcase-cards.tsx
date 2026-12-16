"use client";

import type { ReactNode } from "react";

function Card({
  title,
  sub,
  onClick,
  children,
}: {
  title: string;
  sub: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        className="group relative block h-44 w-full overflow-hidden rounded-2xl border border-neutral-200/80 bg-white text-left shadow-sm transition hover:shadow-md"
      >
        {children}
      </button>
      <p className="mt-2 text-sm font-medium text-neutral-900">{title}</p>
      <p className="text-xs text-neutral-500">{sub}</p>
    </div>
  );
}

function Bottle() {
  return (
    <div className="relative mx-2 flex flex-col items-center">
      <div className="h-3 w-4 rounded-sm bg-neutral-900" />
      <div className="h-16 w-10 rounded-b-xl rounded-t-md bg-amber-900" />
      <div className="absolute -bottom-2 left-3 h-3 w-14 rounded-full bg-neutral-300 blur-sm" />
    </div>
  );
}

export default function MoreShowcaseCards({ onPick }: { onPick: (id: string) => void }) {
  return (
    <>
      <Card title="Product shadows" sub="Soft, hard or floating" onClick={() => onPick("product-shadows")}>
        <div className="flex h-full items-center justify-center bg-neutral-50">
          <Bottle />
          <Bottle />
          <Bottle />
        </div>
      </Card>
      <Card title="Resize for marketplaces" sub="Listing sizes in one click" onClick={() => onPick("marketplace-ready")}>
        <div className="flex h-full items-center justify-center bg-neutral-50">
          <div className="flex h-28 w-36 items-center justify-center border border-dashed border-neutral-500">
            <div className="h-14 w-16 rounded-b-2xl rounded-t-md border border-stone-300 bg-stone-100" />
          </div>
        </div>
      </Card>
      <Card title="Remove object" sub="Erase dust, tags and cables" onClick={() => onPick("remove-object")}>
        <div className="flex h-full items-center justify-center bg-gradient-to-br from-stone-200 to-amber-50">
          <div className="h-20 w-20 rounded-b-2xl rounded-t-md border border-stone-300 bg-stone-100 shadow-sm" />
        </div>
      </Card>
      <Card title="Upscale" sub="Sharpen a soft product photo" onClick={() => onPick("upscale")}>
        <div className="flex h-full items-center justify-center bg-gradient-to-br from-orange-700 to-red-800">
          <div className="h-20 w-28 rounded-2xl bg-indigo-950 shadow-lg" />
        </div>
      </Card>
    </>
  );
}
