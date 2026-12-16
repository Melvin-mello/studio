"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getProjectPhotoUrl } from "@/lib/storage/project-photos";

type Item = { id: string; name: string; updated_at: string; photoPath?: string | null };

function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function useThumbs(items: Item[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    items.forEach((p) => {
      if (!p.photoPath) return;
      getProjectPhotoUrl(p.photoPath)
        .then((u) => {
          if (live) setUrls((prev) => ({ ...prev, [p.id]: u }));
        })
        .catch(() => {});
    });
    return () => {
      live = false;
    };
  }, [items]);
  return urls;
}

function Thumb({ url, className }: { url?: string; className: string }) {
  return (
    <div
      className={`${className} rounded-xl border border-neutral-200/80 bg-neutral-100 bg-cover bg-center`}
      style={url ? { backgroundImage: `url("${url}")` } : undefined}
    />
  );
}

export default function HomeProjectSections({ projects, onEdit }: { projects: Item[]; onEdit?: (url: string, name: string) => void }) {
  const urls = useThumbs(projects);
  return (
    <div className="mt-10 space-y-10">
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-neutral-500">Continue editing</h2>
          <Link href="/projects" className="text-xs text-neutral-500 hover:text-neutral-900">See all &rarr;</Link>
        </div>
        {projects.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">No projects yet. Upload a photo to start one.</p>
        ) : (
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
            {projects.map((p) => (
              <Link key={p.id} href={`/projects/${p.id}`} className="w-40 shrink-0">
                <Thumb url={urls[p.id]} className="h-28 w-full" />
                <p className="mt-2 truncate text-sm font-medium text-neutral-900">{p.name}</p>
                <p className="text-xs text-neutral-500" suppressHydrationWarning>{ago(p.updated_at)}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-widest text-neutral-500">Recent photos</h2>
          <Link href="/projects" className="text-xs text-neutral-500 hover:text-neutral-900">Open library &rarr;</Link>
        </div>
        {projects.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-4">
            {projects.map((p) => (
              <button key={p.id} type="button" onClick={() => { const u = urls[p.id]; if (u) onEdit?.(u, p.name); }} className="block w-full text-left">
                <Thumb url={urls[p.id]} className="h-44 w-full" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
