"use client";

import { Suspense, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const PhotoCanvas = dynamic(
  () => import("@/components/editor/photo-canvas"),
  { ssr: false }
);

const DEFAULT_PROJECT_ID = "7089c29c-f27e-4a14-936c-b5f9898b1e19";

function EditorWorkspace() {
  const searchParams = useSearchParams();
  const projectId = searchParams.get("projectId") || DEFAULT_PROJECT_ID;
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.id) {
        setUserId(data.user.id);
      }
    });
  }, []);

  return (
    <main className="relative flex h-dvh min-h-0 w-full flex-col overflow-hidden bg-white px-2 py-2 text-neutral-900 sm:px-4 sm:py-3">
      {sidebarOpen && (
        <>
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/25"
          />
          <aside className="fixed inset-y-3 left-3 z-50 flex h-[calc(100dvh-1.5rem)] w-60 shrink-0 flex-col justify-between overflow-hidden rounded-3xl border border-neutral-200/90 bg-white p-4 shadow-[0_2px_16px_rgba(0,0,0,0.04)]">
            <div className="shrink-0">
              <div className="mb-4 flex items-center justify-between px-1">
                <Link
                  href="/dashboard"
                  onClick={() => setSidebarOpen(false)}
                  className="text-xl font-extrabold tracking-tight text-neutral-950"
                >
                  studio
                </Link>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  title="Close sidebar"
                  aria-label="Close sidebar"
                  className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <path d="M9 3v18" />
                  </svg>
                </button>
              </div>

              <nav aria-label="Editor navigation" className="space-y-0.5">
                <Link
                  href="/dashboard"
                  onClick={() => setSidebarOpen(false)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-neutral-600 transition hover:bg-neutral-100/70 hover:text-neutral-900"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 10.5L12 3l9 7.5" />
                    <path d="M5 9.5V20h14V9.5" />
                  </svg>
                  <span>Dashboard</span>
                </Link>

                <Link
                  href="/background-remover"
                  onClick={() => setSidebarOpen(false)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-neutral-600 transition hover:bg-neutral-100/70 hover:text-neutral-900"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3l1.9 4.1L18 9l-4.1 1.9L12 15l-1.9-4.1L6 9l4.1-1.9L12 3z" />
                    <path d="M19 15l1 2.2L22.2 18 20 19l-1 2.2L18 19l-2.2-1 2.2-1L19 15z" />
                  </svg>
                  <span>Create with AI</span>
                </Link>
              </nav>
            </div>
          </aside>
        </>
      )}

      <div className="mb-1 flex shrink-0 items-center">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          title="Open sidebar"
          aria-label="Open sidebar"
          className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 3v18" />
          </svg>
          <span>Menu</span>
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        <PhotoCanvas userId={userId} projectId={projectId} embedded />
      </div>
    </main>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={<p className="p-8">Loading editor...</p>}>
      <EditorWorkspace />
    </Suspense>
  );
}
