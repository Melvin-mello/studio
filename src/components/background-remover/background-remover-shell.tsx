"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const PENDING_PHOTO_KEY = "instasize_pending_photo_data_url";
const PENDING_PHOTO_NAME_KEY = "instasize_pending_photo_name";
const EDITOR_PHOTO_KEY = "studio:pending-photo-url";
const EDITOR_PHOTO_NAME_KEY = "studio:pending-photo-name";

type InspectorTab = "background" | "shadow" | "scenes" | "size";

type BgSwatch = {
  id: string;
  label: string;
  color: string | null;
  isCustom?: boolean;
};

const SWATCHES: BgSwatch[] = [
  { id: "transparent", label: "Transparent", color: null },
  { id: "white", label: "White", color: "#ffffff" },
  { id: "black", label: "Black", color: "#111827" },
  { id: "gray", label: "Gray", color: "#9ca3af" },
  { id: "red", label: "Red", color: "#ef4444" },
  { id: "orange", label: "Orange", color: "#f97316" },
  { id: "yellow", label: "Yellow", color: "#facc15" },
  { id: "green", label: "Green", color: "#22c55e" },
  { id: "blue", label: "Blue", color: "#3b82f6" },
  { id: "purple", label: "Purple", color: "#a855f7" },
  { id: "pink", label: "Pink", color: "#ec4899" },
  { id: "custom", label: "Custom", color: "#6366f1", isCustom: true },
];

const SCENE_BACKDROPS = [
  { id: "none", label: "Clean Studio", css: "transparent" },
  {
    id: "sunrise",
    label: "Warm Desk",
    css: "linear-gradient(135deg, #fef3c7 0%, #fde68a 50%, #f59e0b 100%)",
  },
  {
    id: "mist",
    label: "Soft Daylight",
    css: "linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)",
  },
  {
    id: "obsidian",
    label: "Dark Showroom",
    css: "radial-gradient(circle at 50% 35%, #334155 0%, #0f172a 100%)",
  },
];

const SIZE_PRESETS = [
  { id: "auto", label: "Original", ratio: null },
  { id: "square", label: "1:1 Square", ratio: 1 },
  { id: "portrait", label: "4:5 Feed", ratio: 4 / 5 },
  { id: "landscape", label: "4:3 Product", ratio: 4 / 3 },
];

function yieldToUI(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.setTimeout(resolve, 16);
    });
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read blob as data URL"));
    };
    reader.onerror = () => reject(new Error("FileReader error"));
    reader.readAsDataURL(blob);
  });
}

function getImageDimensions(dataUrl: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve({ w: img.width, h: img.height });
    img.onerror = () => reject(new Error("Failed to inspect image dimensions"));
    img.src = dataUrl;
  });
}

async function prepareUploadFile(
  srcDataUrl: string,
  fileName: string,
  maxSide = 1024
): Promise<File> {
  await yieldToUI();

  const img = new window.Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load source image"));
    img.src = srcDataUrl;
  });

  await yieldToUI();

  const scale = Math.min(1, maxSide / img.width, maxSide / img.height);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to encode image for upload"));
      },
      "image/jpeg",
      0.85
    );
  });

  canvas.width = 0;
  canvas.height = 0;

  const safeName = fileName.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${safeName}.jpg`, { type: "image/jpeg" });
}

function renderComposedExport(
  cutoutDataUrl: string,
  bgColor: string | null,
  customColor: string,
  shadowEnabled: boolean,
  sceneCss: string,
  sizeRatio: number | null
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      let outW = img.width;
      let outH = img.height;

      if (sizeRatio) {
        if (img.width / img.height > sizeRatio) {
          outW = img.width;
          outH = Math.round(img.width / sizeRatio);
        } else {
          outH = img.height;
          outW = Math.round(img.height * sizeRatio);
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas unavailable"));
        return;
      }

      const activeHex =
        bgColor === null ? null : bgColor === "#6366f1" ? customColor : bgColor;

      if (activeHex) {
        ctx.fillStyle = activeHex;
        ctx.fillRect(0, 0, outW, outH);
      } else if (sceneCss !== "transparent") {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, 0, outW, outH);
      }

      const pad = Math.round(Math.min(outW, outH) * 0.08);
      const availW = Math.max(40, outW - pad * 2);
      const availH = Math.max(40, outH - pad * 2);
      const scale = Math.min(availW / img.width, availH / img.height);
      const drawW = Math.round(img.width * scale);
      const drawH = Math.round(img.height * scale);
      const dx = Math.round((outW - drawW) / 2);
      const dy = Math.round((outH - drawH) / 2);

      if (shadowEnabled) {
        ctx.save();
        ctx.shadowColor = "rgba(15, 23, 42, 0.28)";
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 14;
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(img, dx, dy, drawW, drawH);
      }

      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("Failed to render export"));
    img.src = cutoutDataUrl;
  });
}

export default function BackgroundRemoverShell() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const colorInputRef = useRef<HTMLInputElement>(null);
  const didMountRef = useRef(false);

  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("product-photo.png");
  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({
    w: 736,
    h: 552,
  });
  const [approxBytes, setApproxBytes] = useState<number>(361 * 1024);
  const [processing, setProcessing] = useState(false);
  const [cutoutReady, setCutoutReady] = useState(false);

  const [holdingOriginal, setHoldingOriginal] = useState(false);
  const [zoom, setZoom] = useState(1);

  const [activeTab, setActiveTab] = useState<InspectorTab>("background");
  const [selectedSwatchId, setSelectedSwatchId] = useState<string>("transparent");
  const [customColor, setCustomColor] = useState<string>("#6366f1");
  const [shadowEnabled, setShadowEnabled] = useState<boolean>(true);
  const [selectedSceneId, setSelectedSceneId] = useState<string>("none");
  const [selectedSizeId, setSelectedSizeId] = useState<string>("auto");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const removeViaBackendWorker = useCallback(
    async (src: string, name: string) => {
      setProcessing(true);
      setCutoutReady(false);
      setStatusMessage(null);
      try {
        const uploadFile = await prepareUploadFile(src, name, 1024);
        const body = new FormData();
        body.append("image", uploadFile);

        const res = await fetch("/api/remove-background", {
          method: "POST",
          body,
        });

        if (!res.ok) {
          const errJson = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            errJson?.error ?? `Worker request failed (${res.status})`
          );
        }

        const resultBlob = await res.blob();
        const dataUrl = await blobToDataUrl(resultBlob);
        const dims = await getImageDimensions(dataUrl);

        setCutoutUrl(dataUrl);
        setDimensions(dims);
        setApproxBytes(resultBlob.size);
        setCutoutReady(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("Background removal worker error:", err);
        setStatusMessage(msg);
      } finally {
        setProcessing(false);
      }
    },
    []
  );

  useEffect(() => {
    if (didMountRef.current) return;
    didMountRef.current = true;

    try {
      const pendingData = sessionStorage.getItem(PENDING_PHOTO_KEY);
      const pendingName = sessionStorage.getItem(PENDING_PHOTO_NAME_KEY);
      if (pendingData) {
        sessionStorage.removeItem(PENDING_PHOTO_KEY);
        sessionStorage.removeItem(PENDING_PHOTO_NAME_KEY);
        const resolvedName = pendingName || "product-photo.png";
        setSourceUrl(pendingData);
        setFileName(resolvedName);
        void removeViaBackendWorker(pendingData, resolvedName);
      }
    } catch {
      // Ignore sessionStorage issues
    }
  }, [removeViaBackendWorker]);

  function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSourceUrl(reader.result);
        void removeViaBackendWorker(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  const activeSwatch = useMemo(
    () => SWATCHES.find((s) => s.id === selectedSwatchId) ?? SWATCHES[0],
    [selectedSwatchId]
  );

  const activeScene = useMemo(
    () =>
      SCENE_BACKDROPS.find((s) => s.id === selectedSceneId) ?? SCENE_BACKDROPS[0],
    [selectedSceneId]
  );

  const activeSize = useMemo(
    () => SIZE_PRESETS.find((s) => s.id === selectedSizeId) ?? SIZE_PRESETS[0],
    [selectedSizeId]
  );

  const resolvedBackgroundStyle = useMemo(() => {
    if (holdingOriginal) return undefined;
    if (selectedSwatchId === "transparent") {
      if (activeScene.id !== "none") {
        return { background: activeScene.css };
      }
      return undefined;
    }
    if (activeSwatch.isCustom) {
      return { backgroundColor: customColor };
    }
    return { backgroundColor: activeSwatch.color ?? undefined };
  }, [
    holdingOriginal,
    selectedSwatchId,
    activeSwatch,
    customColor,
    activeScene,
  ]);

  const showCheckerboard =
    !holdingOriginal &&
    selectedSwatchId === "transparent" &&
    activeScene.id === "none";

  const formattedSizeKb = Math.max(1, Math.round(approxBytes / 1024));
  const bgSummaryLabel =
    selectedSwatchId === "transparent"
      ? "Transparent background"
      : `${activeSwatch.label} background`;

  async function handleDownload() {
    if (!cutoutUrl || !cutoutReady) return;
    try {
      const exported = await renderComposedExport(
        cutoutUrl,
        activeSwatch.color,
        customColor,
        shadowEnabled,
        activeScene.css,
        activeSize.ratio
      );
      const link = document.createElement("a");
      link.href = exported;
      const baseName = fileName.replace(/\.[^.]+$/, "") || "cutout";
      link.download = `${baseName}-${selectedSwatchId}.png`;
      link.click();
    } catch (err) {
      console.error(err);
      setStatusMessage("Export failed.");
    }
  }

  async function handleEditInEditor() {
    if (!cutoutUrl || !cutoutReady) return;
    try {
      const exported = await renderComposedExport(
        cutoutUrl,
        activeSwatch.color,
        customColor,
        shadowEnabled,
        activeScene.css,
        activeSize.ratio
      );
      try {
        sessionStorage.setItem(EDITOR_PHOTO_KEY, exported);
        sessionStorage.setItem(
          EDITOR_PHOTO_NAME_KEY,
          `${fileName.replace(/\.[^.]+$/, "") || "cutout"}-bg-removed.png`
        );
      } catch {
        // Ignore storage quota issues
      }
      router.push("/editor");
    } catch (err) {
      console.error(err);
      router.push("/editor");
    }
  }

  const displayedImageSrc = holdingOriginal
    ? sourceUrl
    : cutoutReady
    ? cutoutUrl
    : sourceUrl;

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f5] text-neutral-900 lg:flex-row">
      {/* Left Canvas Area */}
      <div className="relative flex min-h-[540px] flex-1 flex-col justify-between p-4 sm:p-6">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleUpload}
          className="hidden"
        />
        <input
          ref={colorInputRef}
          type="color"
          value={customColor}
          onChange={(e) => {
            setCustomColor(e.target.value);
            setSelectedSwatchId("custom");
          }}
          className="hidden"
        />

        {/* Top Bar: Close X & Hold to see original */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/dashboard"
            aria-label="Back to dashboard"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-neutral-700 shadow-xs transition hover:bg-neutral-100 hover:text-neutral-950"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {sourceUrl && (
              <button
                type="button"
                onClick={() => void removeViaBackendWorker(sourceUrl, fileName)}
                disabled={processing}
                className="rounded-full border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-neutral-700 shadow-xs transition hover:bg-neutral-50 disabled:opacity-40"
              >
                Re-run cutout
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-700 shadow-xs transition hover:bg-neutral-50"
            >
              Change photo
            </button>

            <button
              type="button"
              onMouseDown={() => setHoldingOriginal(true)}
              onMouseUp={() => setHoldingOriginal(false)}
              onMouseLeave={() => setHoldingOriginal(false)}
              onTouchStart={() => setHoldingOriginal(true)}
              onTouchEnd={() => setHoldingOriginal(false)}
              onClick={() => setHoldingOriginal((prev) => !prev)}
              disabled={!sourceUrl}
              className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium shadow-xs transition disabled:opacity-40 ${
                holdingOriginal
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
              }`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>Hold to see original</span>
            </button>
          </div>
        </div>

        {/* Floating Left Pill Toolbar */}
        <div className="pointer-events-auto absolute left-4 top-1/2 z-10 flex -translate-y-1/2 flex-col items-center gap-2 rounded-full border border-neutral-200/80 bg-white/95 px-1.5 py-2.5 shadow-sm backdrop-blur-xs sm:left-6">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))
            }
            title="Zoom in"
            aria-label="Zoom in"
            className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="11" y1="8" x2="11" y2="14" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))
            }
            title="Zoom out"
            aria-label="Zoom out"
            className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setSelectedSwatchId("transparent");
              setSelectedSceneId("none");
              setSelectedSizeId("auto");
            }}
            title="Reset view"
            aria-label="Reset view"
            className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        </div>

        {/* Center Preview Canvas */}
        <div className="my-4 flex flex-1 items-center justify-center pl-8 sm:pl-10">
          {displayedImageSrc ? (
            <div
              style={{
                ...resolvedBackgroundStyle,
                transform: `scale(${zoom})`,
                ...(showCheckerboard
                  ? {
                      backgroundImage:
                        "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)",
                      backgroundSize: "16px 16px",
                      backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
                      backgroundColor: "#ffffff",
                    }
                  : {}),
              }}
              className="flex max-h-[540px] max-w-full items-center justify-center overflow-hidden rounded-xl border border-neutral-200/80 p-5 shadow-xs transition-transform"
            >
              <img
                src={displayedImageSrc}
                alt={fileName}
                style={{
                  filter:
                    !holdingOriginal && shadowEnabled
                      ? "drop-shadow(0 12px 20px rgba(15, 23, 42, 0.22))"
                      : undefined,
                }}
                className="max-h-[470px] w-auto object-contain select-none"
              />
            </div>
          ) : (
            <div className="flex max-w-md flex-col items-center rounded-2xl border border-dashed border-neutral-300 bg-white px-8 py-12 text-center">
              <p className="text-base font-semibold text-neutral-900">
                Upload a photo to remove its background
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Or start from the Product Photos dropzone on your dashboard.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 rounded-full bg-neutral-900 px-5 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
              >
                Choose image
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pl-10 text-[11px] text-neutral-400">
          <span>
            {processing
              ? "Processing on Cloudflare Worker..."
              : statusMessage ??
                (cutoutReady
                  ? "Cloudflare Worker cutout ready."
                  : "Waiting for image...")}
          </span>
        </div>
      </div>

      {/* Right Inspector Sidebar */}
      <aside className="flex w-full shrink-0 flex-col justify-between border-t border-neutral-200 bg-white p-5 lg:w-[370px] lg:border-l lg:border-t-0">
        <div>
          {/* Primary Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!cutoutUrl || !cutoutReady || processing}
              className="flex items-center justify-center gap-1.5 rounded-full bg-neutral-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-40"
            >
              <span>↓</span>
              <span>Download</span>
            </button>

            <button
              type="button"
              onClick={handleEditInEditor}
              disabled={!cutoutUrl || !cutoutReady || processing}
              className="flex items-center justify-center rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-900 transition hover:bg-neutral-50 disabled:opacity-40"
            >
              Edit in editor
            </button>
          </div>

          {/* File Metadata */}
          <div className="mt-2.5 text-center text-[11px] leading-relaxed text-neutral-400">
            <p>{bgSummaryLabel}</p>
            <p>
              PNG · {dimensions.w}×{dimensions.h} · {formattedSizeKb} KB
            </p>
          </div>

          {/* Write the listing link */}
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() =>
                setStatusMessage(
                  "Listing copy helper: add product title, key specs, and pricing in the Editor."
                )
              }
              className="text-xs font-medium text-neutral-500 underline underline-offset-4 hover:text-neutral-900"
            >
              Write the listing →
            </button>
          </div>

          {/* 4 Inspector Tabs: Background | Shadow | Scenes | Size */}
          <div className="mt-5 grid grid-cols-4 border-b border-neutral-200 text-center text-xs">
            {(
              [
                ["background", "Background"],
                ["shadow", "Shadow"],
                ["scenes", "Scenes"],
                ["size", "Size"],
              ] as [InspectorTab, string][]
            ).map(([tabKey, tabLabel]) => {
              const isActive = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`flex flex-col items-center gap-1 border-b-2 pb-2.5 pt-1 font-medium transition ${
                    isActive
                      ? "border-neutral-900 text-neutral-950"
                      : "border-transparent text-neutral-400 hover:text-neutral-700"
                  }`}
                >
                  <span>{tabLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {activeTab === "background" && (
            <div className="mt-4 grid grid-cols-4 gap-x-2.5 gap-y-3.5">
              {SWATCHES.map((swatch) => {
                const selected = selectedSwatchId === swatch.id;
                const previewBg = swatch.isCustom
                  ? customColor
                  : swatch.color ?? undefined;

                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => {
                      setSelectedSwatchId(swatch.id);
                      if (swatch.isCustom) {
                        colorInputRef.current?.click();
                      }
                    }}
                    className="group flex flex-col items-center gap-1"
                  >
                    <div
                      style={
                        swatch.isCustom
                          ? {
                              background:
                                "conic-gradient(from 0deg, #ef4444, #f59e0b, #22c55e, #3b82f6, #a855f7, #ec4899, #ef4444)",
                            }
                          : previewBg
                          ? { backgroundColor: previewBg }
                          : {
                              backgroundImage:
                                "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)",
                              backgroundSize: "10px 10px",
                              backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0",
                              backgroundColor: "#ffffff",
                            }
                      }
                      className={`flex h-12 w-full items-center justify-center overflow-hidden rounded-xl border transition ${
                        selected
                          ? "border-neutral-950 ring-2 ring-neutral-950 ring-offset-1"
                          : "border-neutral-200 group-hover:border-neutral-300"
                      }`}
                    >
                      {cutoutUrl && !swatch.isCustom && (
                        <img
                          src={cutoutUrl}
                          alt=""
                          className="h-8 w-8 object-contain"
                        />
                      )}
                    </div>
                    <span
                      className={`text-[11px] ${
                        selected
                          ? "font-semibold text-neutral-950"
                          : "text-neutral-500"
                      }`}
                    >
                      {swatch.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === "shadow" && (
            <div className="mt-4 space-y-3 rounded-xl border border-neutral-200/80 bg-neutral-50 p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-neutral-800">
                  Drop shadow on subject
                </span>
                <button
                  type="button"
                  onClick={() => setShadowEnabled((s) => !s)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    shadowEnabled
                      ? "bg-neutral-900 text-white"
                      : "bg-neutral-200 text-neutral-700"
                  }`}
                >
                  {shadowEnabled ? "On" : "Off"}
                </button>
              </div>
              <p className="text-[11px] text-neutral-500">
                Adds a soft studio grounding shadow behind your product cutout.
              </p>
            </div>
          )}

          {activeTab === "scenes" && (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {SCENE_BACKDROPS.map((scene) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    setSelectedSceneId(scene.id);
                    if (scene.id !== "none") setSelectedSwatchId("transparent");
                  }}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    selectedSceneId === scene.id
                      ? "border-neutral-950 bg-neutral-900 text-white"
                      : "border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50"
                  }`}
                >
                  <div
                    style={{
                      background:
                        scene.css === "transparent" ? "#f3f4f6" : scene.css,
                    }}
                    className="mb-1.5 h-10 w-full rounded-lg border border-black/10"
                  />
                  <span className="text-xs font-medium">{scene.label}</span>
                </button>
              ))}
            </div>
          )}

          {activeTab === "size" && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {SIZE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSelectedSizeId(preset.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition ${
                    selectedSizeId === preset.id
                      ? "border-neutral-950 bg-neutral-900 text-white"
                      : "border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer Batch Link */}
        <div className="mt-6 border-t border-neutral-100 pt-3 text-center">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs font-medium text-neutral-500 hover:text-neutral-900"
          >
            Got more product photos? Do them all at once →
          </button>
        </div>
      </aside>
    </div>
  );
}
