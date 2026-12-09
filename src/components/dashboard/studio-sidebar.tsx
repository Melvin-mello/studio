"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/editor", label: "Studio Editor" },
  { href: "/background-remover", label: "BG Remover" },
];

export default function StudioSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`shrink-0 border-r border-neutral-200 bg-white transition-all ${
        collapsed ? "w-16" : "w-56"
      }`}
    >
      <div className="flex h-full flex-col justify-between p-3">
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2 pt-1">
            {!collapsed && (
              <span className="text-sm font-semibold tracking-tight text-neutral-900">
                Studio Workspace
              </span>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="rounded-md border border-neutral-200 px-2 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
            >
              {collapsed ? "→" : "←"}
            </button>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center rounded-lg px-3 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-neutral-900 text-white"
                      : "text-neutral-700 hover:bg-neutral-100"
                  }`}
                >
                  <span className="truncate">{collapsed ? item.label.slice(0, 2).toUpperCase() : item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {!collapsed && (
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 text-[11px] text-neutral-500">
            <p className="font-medium text-neutral-700">Canvas & Layers</p>
            <p className="mt-0.5">Use Select, Brush, Erase, Crop, Filters, Text, or Stickers.</p>
          </div>
        )}
      </div>
    </aside>
  );
}
