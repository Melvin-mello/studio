"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import HomeProjectSections from "./home-project-sections";
import HomeBottomSections from "./home-bottom-sections";
import AiChat from "./ai-chat";

const PhotoCanvas = dynamic(
  () => import("@/components/editor/photo-canvas"),
  { ssr: false }
);

export type DashboardProjectItem = {
  id: string;
  name: string;
  updated_at: string;
  photoPath?: string | null;
};

type DashboardShellProps = {
  displayName: string;
  email: string;
  plan: string;
  credits: number;
  projectCount: number;
  recentProjects: DashboardProjectItem[];
};

const PENDING_PHOTO_KEY = "instasize_pending_photo_data_url";
const PENDING_PHOTO_NAME_KEY = "instasize_pending_photo_name";

function getTimeGreeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardShell({
  displayName,
  email,
  plan,
  credits,
  projectCount,
  recentProjects,
}: DashboardShellProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const presetInputRef = useRef<HTMLInputElement>(null);
  const pendingPresetRef = useRef<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [greeting, setGreeting] = useState("Good morning");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [language, setLanguage] = useState<"English" | "Swahili">("English");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"home" | "editor" | "chat">("home");
  const [editorPreset, setEditorPreset] = useState<string | undefined>(undefined);

  const shortHandle =
    email.length > 16 ? `${email.slice(0, 14)}...` : email || displayName;
  const initial = (displayName.charAt(0) || "M").toUpperCase();

  useEffect(() => {
    setGreeting(getTimeGreeting(new Date().getHours()));
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 20);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setProfileOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function queueFileAndOpenEditor(file: File | undefined, presetMode?: string) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a valid image file (PNG, JPG, or WEBP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("Image must be 10 MB or smaller.");
      return;
    }

    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        try {
          const photoKey = presetMode ? "studio:pending-photo-url" : PENDING_PHOTO_KEY;
          const nameKey = presetMode ? "studio:pending-photo-name" : PENDING_PHOTO_NAME_KEY;
          sessionStorage.setItem(photoKey, reader.result);
          sessionStorage.setItem(nameKey, file.name);
        } catch {
          // Ignore storage quota errors and still navigate to editor
        }
      }
      if (presetMode) {
        setEditorPreset(presetMode);
        setActiveView("editor");
        return;
      }
      router.push("/background-remover");
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    queueFileAndOpenEditor(e.target.files?.[0]);
    e.target.value = "";
  }

  function pickPreset(id: string) {
    pendingPresetRef.current = id;
    presetInputRef.current?.click();
  }

  function handlePresetFileChange(e: ChangeEvent<HTMLInputElement>) {
    const id = pendingPresetRef.current;
    pendingPresetRef.current = null;
    queueFileAndOpenEditor(e.target.files?.[0], id ?? undefined);
    e.target.value = "";
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    queueFileAndOpenEditor(e.dataTransfer.files?.[0]);
  }

  const quickActions = [
    { label: "Open Photo Editor", href: "/editor", meta: "Workspace" },
    { label: "New Session", href: "/editor?new=1", meta: "Canvas" },
    { label: "All Saved Projects", href: "/projects", meta: `${projectCount} saved` },
    {
      label: `Plan & Credits (${plan} · ${credits} credits)`,
      href: "/dashboard#plan",
      meta: "Account",
    },
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProjects = normalizedQuery
    ? recentProjects.filter((p) => p.name.toLowerCase().includes(normalizedQuery))
    : recentProjects;
  const filteredActions = normalizedQuery
    ? quickActions.filter((a) => a.label.toLowerCase().includes(normalizedQuery))
    : quickActions;

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <div className="mx-auto flex min-h-screen max-w-[1600px] items-start gap-6 p-3 sm:p-4">
        {sidebarOpen ? (
        <>
        <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-40 bg-black/25 lg:hidden" />
        <aside className="fixed inset-y-3 left-3 z-50 flex h-[calc(100vh-1.5rem)] w-60 shrink-0 flex-col justify-between overflow-hidden rounded-3xl border border-neutral-200/90 bg-white p-4 shadow-[0_2px_16px_rgba(0,0,0,0.04)] lg:static lg:z-auto lg:top-4 lg:h-[calc(100vh-2rem)]">
          {/* Top Fixed Controls */}
          <div className="shrink-0">
            <div className="mb-4 flex items-center justify-between px-1">
              <Link
                href="/dashboard"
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

            <Link
              href="/editor"
              className="mb-3 flex w-full items-center gap-2.5 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-900 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-neutral-300 hover:bg-neutral-50"
            >
              <span className="text-base leading-none text-neutral-700">+</span>
              <span>New session</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                setTimeout(() => searchInputRef.current?.focus(), 20);
              }}
              className="mb-2 flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-neutral-500 transition hover:bg-neutral-100/80 hover:text-neutral-800"
            >
              <span className="flex items-center gap-2.5">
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
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
                <span>Search</span>
              </span>
              <kbd className="rounded-md border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[11px] font-medium text-neutral-400">
                Ctrl K
              </kbd>
            </button>
          </div>

          {/* Independently Scrollable Navigation Panel */}
          <div className="my-1 min-h-0 flex-1 overflow-y-auto pr-1">
            <nav aria-label="Primary" className="space-y-0.5">
              <button
                type="button"
                onClick={() => setActiveView("home")}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                  activeView === "home"
                    ? "bg-neutral-100 font-medium text-neutral-950"
                    : "text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-900"
                }`}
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
                <span>Home</span>
              </button>

              <Link href="/projects"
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
                  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
                </svg>
                <span>Projects</span>
              </Link>

              <button
                type="button"
                onClick={() => setActiveView("editor")}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                  activeView === "editor"
                    ? "bg-neutral-100 font-medium text-neutral-950"
                    : "text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-900"
                }`}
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
                  <path d="M6 2v14a2 2 0 0 0 2 2h14" />
                  <path d="M18 22V8a2 2 0 0 0-2-2H2" />
                </svg>
                <span>Editor</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView("chat")}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                  activeView === "chat"
                    ? "bg-neutral-100 font-medium text-neutral-950"
                    : "text-neutral-600 hover:bg-neutral-100/70 hover:text-neutral-900"
                }`}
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
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>AI Chat</span>
              </button>

            </nav>
          </div>

          {/* Bottom Fixed Promo, Language & Profile */}
          <div className="shrink-0 space-y-2.5 pt-2">
            <div
              id="plan"
              className="flex items-center justify-between gap-2 rounded-2xl border border-neutral-200/90 bg-white px-3 py-2.5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-neutral-700">
                  AI edits are part of Pro
                </p>
                <p className="text-[11px] text-neutral-400">
                  {plan} · {credits} credits
                </p>
              </div>
              <Link
                href="/editor"
                className="shrink-0 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-800 transition hover:bg-neutral-50"
              >
                Try free
              </Link>
            </div>

            <button
              type="button"
              onClick={() =>
                setLanguage((prev) => (prev === "English" ? "Swahili" : "English"))
              }
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-neutral-700 transition hover:bg-neutral-100/70"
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
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span>{language}</span>
            </button>

            <div className="relative">
              {profileOpen && (
                <div className="mb-2 space-y-2 rounded-2xl border border-neutral-200 bg-white p-3 shadow-md">
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span>Plan: {plan}</span>
                    <span>Credits: {credits}</span>
                  </div>
                  <Link
                    href="/projects"
                    className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                  >
                    Saved projects ({projectCount})
                  </Link>
                  <form action="/logout" method="post">
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
                    >
                      Sign out
                    </button>
                  </form>
                </div>
              )}

              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-neutral-100/70"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-neutral-950 text-xs font-semibold text-white">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-neutral-900">
                      {displayName}
                    </p>
                    <p className="truncate text-[11px] text-neutral-400">
                      {shortHandle}
                    </p>
                  </div>
                </div>
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`shrink-0 text-neutral-500 transition-transform ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            </div>
          </div>
        </aside>
        </>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            title="Open sidebar"
            aria-label="Open sidebar"
            className="fixed left-3 top-3 z-30 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-700 shadow-sm transition hover:bg-neutral-100 sm:left-4 sm:top-4"
          >
            ☰ Sidebar
          </button>
        )}

        {/* Main Workspace Canvas */}
        <main className={activeView !== "home" ? "flex h-dvh min-w-0 flex-1 flex-col overflow-hidden px-2 py-2 sm:px-4 sm:py-3" : "flex min-h-screen min-w-0 flex-1 flex-col px-2 py-6 sm:px-6"}>
          {activeView === "editor" ? (
            <PhotoCanvas embedded presetMode={editorPreset} />
          ) : activeView === "chat" ? (
            <div className="min-h-0 flex-1">
              <AiChat />
            </div>
          ) : (
            <>
          <header className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-neutral-950 sm:text-[34px]">
              {greeting}, {displayName}
            </h1>
            <p className="mt-1.5 text-sm text-neutral-400">
              What are we making today?
            </p>
          </header>

          {statusNotice && (
            <div className="mx-auto mt-4 flex w-full max-w-4xl items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2 text-xs text-neutral-700">
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="ml-3 font-medium text-neutral-500 hover:text-neutral-900"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Product Photos Section */}
          <section className="mx-auto mt-10 w-full max-w-4xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                PRODUCT PHOTOS
              </h2>
              <Link
                href="/projects"
                className="text-xs font-medium text-neutral-400 transition hover:text-neutral-700"
              >
                {projectCount} {projectCount === 1 ? "project" : "projects"}
              </Link>
            </div>

            {/* Dashed Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex min-h-[250px] flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-12 text-center transition ${
                isDragging
                  ? "border-neutral-900 bg-neutral-50"
                  : "border-neutral-300/90 bg-white hover:border-neutral-400"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-100 text-neutral-600">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="4" width="18" height="16" rx="2.5" />
                  <circle cx="8.5" cy="9.5" r="1.5" />
                  <path d="M21 15l-5-5L5 20" />
                  <path d="M18 3v4" />
                  <path d="M16 5h4" />
                </svg>
              </div>

              <p className="text-lg font-semibold text-neutral-900">
                Start from a product photo
              </p>
              <p className="mt-1 text-sm text-neutral-400">
                Drop a photo here and we cut out the background
              </p>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-5 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-neutral-800"
              >
                Upload photo
              </button>

              {uploadError && (
                <p className="mt-3 text-xs font-medium text-rose-600">
                  {uploadError}
                </p>
              )}
            </div>
          </section>
          <input ref={presetInputRef} type="file" accept="image/*" onChange={handlePresetFileChange} className="hidden" />
          <HomeProjectSections projects={recentProjects} onEdit={async (url, name) => { try { const r = await fetch(url); const b = await r.blob(); queueFileAndOpenEditor(new File([b], `${name}.png`, { type: b.type || "image/png" })); } catch { setUploadError("Could not open that photo."); } }} />
          <HomeBottomSections />
            </>
          )}
        </main>
      </div>

      {/* Command Search Modal (Ctrl+K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-24 backdrop-blur-[1px]"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-neutral-200 pb-3">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-neutral-400"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search actions or saved projects..."
                className="flex-1 bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-md px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                Esc
              </button>
            </div>

            <div className="mt-3 max-h-72 space-y-3 overflow-y-auto">
              <div>
                <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Quick Actions
                </p>
                <div className="space-y-1">
                  {filteredActions.map((action) => (
                    <Link
                      key={action.label}
                      href={action.href}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-neutral-800 hover:bg-neutral-100"
                    >
                      <span>{action.label}</span>
                      <span className="text-xs text-neutral-400">
                        {action.meta}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Recent Projects
                </p>
                {filteredProjects.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-neutral-400">
                    No matching projects found.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {filteredProjects.map((project) => (
                      <Link
                        key={project.id}
                        href={`/projects/${project.id}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-neutral-800 hover:bg-neutral-100"
                      >
                        <span className="truncate">{project.name}</span>
                        <span className="ml-2 shrink-0 text-xs text-neutral-400">
                          Open
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
