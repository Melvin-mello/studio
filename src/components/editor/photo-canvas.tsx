"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Stage, Layer, Image as KonvaImage, Rect, Text, Line } from "react-konva";
import Konva from "konva";
import StudioSidebar from "@/components/dashboard/studio-sidebar";
import { uploadProjectPhoto, saveEditorSettings, type EditorSettings } from "@/lib/storage/project-photos";

const STAGE_BASE_W = 736;
const STAGE_BASE_H = 552;
const PENDING_PHOTO_KEY = "studio:pending-photo-url";
const PENDING_PHOTO_NAME_KEY = "studio:pending-photo-name";

type RatioOption = {
  id: string;
  label: string;
  sublabel: string;
  ratio: number | null;
};

const RATIOS: RatioOption[] = [
  { id: "original", label: "Original", sublabel: "Free", ratio: null },
  { id: "square", label: "1:1", sublabel: "Square", ratio: 1 },
  { id: "portrait", label: "4:5", sublabel: "Feed", ratio: 4 / 5 },
  { id: "story", label: "9:16", sublabel: "Story", ratio: 9 / 16 },
  { id: "landscape", label: "4:3", sublabel: "Classic", ratio: 4 / 3 },
  { id: "wide", label: "16:9", sublabel: "Banner", ratio: 16 / 9 },
];

const BORDER_SWATCHES = ["#ffffff", "#18181b", "#f4f4f5", "#fef3c7", "#dbeafe", "#fce7f3", "#dcfce7"];

type FilterPreset = {
  id: string;
  label: string;
  contrast: number;
  saturation: number;
  hue: number;
};

const FILTER_PRESETS: FilterPreset[] = [
  { id: "none", label: "Natural", contrast: 0, saturation: 0, hue: 0 },
  { id: "crisp", label: "Crisp Studio", contrast: 18, saturation: 0.15, hue: 0 },
  { id: "warm", label: "Warm Glow", contrast: 8, saturation: 0.25, hue: 12 },
  { id: "cool", label: "Cool Matte", contrast: 6, saturation: -0.15, hue: -14 },
  { id: "vivid", label: "Pop Vivid", contrast: 22, saturation: 0.45, hue: 4 },
  { id: "mono", label: "Mono", contrast: 16, saturation: -1, hue: 0 },
];

type StudioTemplate = {
  id: string;
  name: string;
  ratioId: string;
  borderColor: string;
  borderSize: number;
  cornerRadius: number;
  filterId: string;
  badge: string | null;
};

const TEMPLATES: StudioTemplate[] = [
  {
    id: "square-card",
    name: "Square Product",
    ratioId: "square",
    borderColor: "#ffffff",
    borderSize: 24,
    cornerRadius: 16,
    filterId: "crisp",
    badge: "NEW",
  },
  {
    id: "story-highlight",
    name: "Story Highlight",
    ratioId: "story",
    borderColor: "#fef3c7",
    borderSize: 20,
    cornerRadius: 24,
    filterId: "warm",
    badge: "TOP PICK",
  },
  {
    id: "editorial-dark",
    name: "Dark Editorial",
    ratioId: "portrait",
    borderColor: "#18181b",
    borderSize: 28,
    cornerRadius: 12,
    filterId: "vivid",
    badge: "LIMITED",
  },
];

const FONT_OPTIONS = [
  { id: "sans", label: "Sans", family: "Inter, system-ui, sans-serif" },
  { id: "serif", label: "Serif", family: "Georgia, serif" },
  { id: "mono", label: "Mono", family: "ui-monospace, SFMono-Regular, monospace" },
];

const BADGE_TAGS = ["NEW", "SALE", "TOP PICK", "LIMITED", "HANDMADE"];
const BADGE_COLORS = ["#111827", "#dc2626", "#2563eb", "#059669", "#d97706"];

type BrushStroke = {
  id: string;
  points: number[];
  color: string;
  strokeWidth: number;
};

type InspectorTab = "borders" | "adjust" | "filters" | "text" | "stickers" | "templates" | "layers" | "more";
type DockToolId = "select" | "ai-brush" | "erase" | "crop" | "filters" | "text" | "stickers";
type LayerKey = "photo" | "brush" | "caption" | "badge";

type PhotoCanvasProps = {
  userId?: string;
  projectId?: string;
  projectTitle?: string;
  presetMode?: string;
  initialSettings?: Partial<EditorSettings> | null;
  initialPhotoUrl?: string | null;
};

export default function PhotoCanvas({
  userId,
  projectId,
  projectTitle,
  presetMode,
  initialSettings,
  initialPhotoUrl,
}: PhotoCanvasProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<InspectorTab>("borders");
  const [activeDockTool, setActiveDockTool] = useState<DockToolId>("select");
  const [selectedLayer, setSelectedLayer] = useState<LayerKey>("photo");
  const [zoomPct, setZoomPct] = useState(100);

  const [ratioId, setRatioId] = useState("original");
  const [borderColor, setBorderColor] = useState("#ffffff");
  const [borderSize, setBorderSize] = useState(0);
  const [cornerRadius, setCornerRadius] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
  const [contrast, setContrast] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [hue, setHue] = useState(0);
  const [selectedFilter, setSelectedFilter] = useState("none");

  const [brushColor, setBrushColor] = useState("#f59e0b");
  const [brushSize, setBrushSize] = useState(8);
  const [strokes, setStrokes] = useState<BrushStroke[]>([]);
  const isDrawingRef = useRef(false);

  const [caption, setCaption] = useState("");
  const [captionColor, setCaptionColor] = useState("#18181b");
  const [captionFontId, setCaptionFontId] = useState("sans");
  const [captionSizeDelta, setCaptionSizeDelta] = useState(0);
  const [captionX, setCaptionX] = useState<number | null>(null);
  const [captionY, setCaptionY] = useState<number | null>(null);

  const [activeBadge, setActiveBadge] = useState<string | null>(null);
  const [badgeBg, setBadgeBg] = useState("#111827");
  const [badgeScaleDelta, setBadgeScaleDelta] = useState(0);
  const [badgeX, setBadgeX] = useState<number | null>(null);
  const [badgeY, setBadgeY] = useState<number | null>(null);

  const [visibleLayers, setVisibleLayers] = useState<Record<LayerKey, boolean>>({
    photo: true,
    brush: true,
    caption: true,
    badge: true,
  });

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const stageRef = useRef<Konva.Stage>(null);
  const imageRef = useRef<Konva.Image>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    if (initialSettings) {
      setRatioId(initialSettings.ratioId ?? "original");
      setBorderColor(initialSettings.borderColor ?? "#ffffff");
      setBorderSize(initialSettings.borderSize ?? 0);
      setCornerRadius(initialSettings.cornerRadius ?? 0);
      setRotation(initialSettings.rotation ?? 0);
      setFlipX(Boolean(initialSettings.flipX));
      setFlipY(Boolean(initialSettings.flipY));
      setContrast(initialSettings.contrast ?? 0);
      setSaturation(initialSettings.saturation ?? 0);
      setHue(initialSettings.hue ?? 0);
      setSelectedFilter(initialSettings.selectedFilter ?? "none");
      setCaption(initialSettings.caption ?? "");
      setCaptionColor(initialSettings.captionColor ?? "#18181b");
      setCaptionFontId(initialSettings.captionFontId ?? "sans");
      setCaptionSizeDelta(initialSettings.captionSizeDelta ?? 0);
      setActiveBadge(initialSettings.activeBadge ?? null);
      setBadgeBg(initialSettings.badgeBg ?? "#111827");
      setBadgeScaleDelta(initialSettings.badgeScaleDelta ?? 0);

      const hasSavedEdits =
        (initialSettings.ratioId && initialSettings.ratioId !== "original") ||
        (initialSettings.borderSize ?? 0) > 0 ||
        (initialSettings.cornerRadius ?? 0) > 0 ||
        (initialSettings.rotation ?? 0) !== 0 ||
        Boolean(initialSettings.flipX) ||
        Boolean(initialSettings.flipY) ||
        (initialSettings.contrast ?? 0) !== 0 ||
        (initialSettings.saturation ?? 0) !== 0 ||
        (initialSettings.hue ?? 0) !== 0 ||
        Boolean(initialSettings.caption) ||
        Boolean(initialSettings.activeBadge);

      if (hasSavedEdits) {
        setIsEditing(true);
      }
    }

    if (initialPhotoUrl) {
      setUrl(initialPhotoUrl);
      setFile(new File([], projectTitle ? `${projectTitle}.png` : "project.png", { type: "image/png" }));
      setMessage(projectTitle ? `Loaded project "${projectTitle}".` : "Loaded saved project photo.");
      return;
    }

    try {
      const pendingDataUrl = sessionStorage.getItem(PENDING_PHOTO_KEY);
      const pendingName = sessionStorage.getItem(PENDING_PHOTO_NAME_KEY) || "product-photo.png";
      if (pendingDataUrl) {
        sessionStorage.removeItem(PENDING_PHOTO_KEY);
        sessionStorage.removeItem(PENDING_PHOTO_NAME_KEY);
        setUrl(pendingDataUrl);
        setFile(new File([], pendingName, { type: "image/png" }));
        setIsEditing(false);
        setMessage(
          presetMode
            ? `Loaded "${pendingName}" (${presetMode}). Click Edit to customize.`
            : `Loaded "${pendingName}" in original state. Click Edit to customize.`
        );
      }
    } catch {
      // Ignore sessionStorage errors
    }
  }, [initialPhotoUrl, initialSettings, presetMode, projectTitle]);

  useEffect(() => {
    if (!url) return;
    const image = new window.Image();
    if (!url.startsWith("data:") && !url.startsWith("blob:")) {
      image.crossOrigin = "anonymous";
    }
    image.onload = () => setImg(image);
    image.src = url;
    return () => {
      if (url.startsWith("blob:")) {
        URL.revokeObjectURL(url);
      }
      setImg(null);
    };
  }, [url]);

  const eRatioId = isEditing ? ratioId : "original";
  const eBorderColor = isEditing ? borderColor : "#ffffff";
  const eBorderSize = isEditing ? borderSize : 0;
  const eCornerRadius = isEditing ? cornerRadius : 0;
  const eRotation = isEditing ? rotation : 0;
  const eFlipX = isEditing ? flipX : false;
  const eFlipY = isEditing ? flipY : false;
  const eContrast = isEditing ? contrast : 0;
  const eSaturation = isEditing ? saturation : 0;
  const eHue = isEditing ? hue : 0;
  const eCaption = isEditing ? caption : "";
  const eCaptionSizeDelta = isEditing ? captionSizeDelta : 0;
  const eBadge = isEditing ? activeBadge : null;
  const eBadgeScaleDelta = isEditing ? badgeScaleDelta : 0;

  useEffect(() => {
    const node = imageRef.current;
    if (!node || !img) return;

    node.clearCache();
    const activeFilters: typeof Konva.Filters.Contrast[] = [];
    if (eContrast !== 0) {
      activeFilters.push(Konva.Filters.Contrast);
    }
    if (eSaturation !== 0 || eHue !== 0) {
      activeFilters.push(Konva.Filters.HSL);
    }

    if (activeFilters.length === 0) {
      node.filters([]);
      node.contrast(0);
      node.saturation(0);
      node.hue(0);
      node.getLayer()?.batchDraw();
      return;
    }

    node.filters(activeFilters);
    node.contrast(eContrast);
    node.saturation(eSaturation);
    node.hue(eHue);
    node.cache();
    node.getLayer()?.batchDraw();
  }, [img, isEditing, eRatioId, eBorderSize, eCornerRadius, eRotation, eFlipX, eFlipY, eContrast, eSaturation, eHue]);

  function resetState() {
    setRatioId("original");
    setBorderColor("#ffffff");
    setBorderSize(0);
    setCornerRadius(0);
    setRotation(0);
    setFlipX(false);
    setFlipY(false);
    setContrast(0);
    setSaturation(0);
    setHue(0);
    setSelectedFilter("none");
    setStrokes([]);
    setCaption("");
    setCaptionColor("#18181b");
    setCaptionFontId("sans");
    setCaptionSizeDelta(0);
    setCaptionX(null);
    setCaptionY(null);
    setActiveBadge(null);
    setBadgeBg("#111827");
    setBadgeScaleDelta(0);
    setBadgeX(null);
    setBadgeY(null);
    setVisibleLayers({ photo: true, brush: true, caption: true, badge: true });
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    if (!picked || !picked.type.startsWith("image/")) return;
    setIsEditing(false);
    resetState();
    setMessage("Photo loaded in original state. Click Edit to customize.");
    setFile(picked);
    setUrl(URL.createObjectURL(picked));
  }

  function handleEditClick() {
    if (!img) return;
    setIsEditing(true);
    setMessage("Editor active. Adjustments start at 0.");
  }

  function handleResetClick() {
    resetState();
    setMessage("All edits reset to 0.");
  }

  function applyFilter(preset: FilterPreset) {
    setSelectedFilter(preset.id);
    setContrast(preset.contrast);
    setSaturation(preset.saturation);
    setHue(preset.hue);
  }

  function applyTemplate(tpl: StudioTemplate) {
    if (img && !isEditing) setIsEditing(true);
    setRatioId(tpl.ratioId);
    setBorderColor(tpl.borderColor);
    setBorderSize(tpl.borderSize);
    setCornerRadius(tpl.cornerRadius);
    setActiveBadge(tpl.badge);
    const foundFilter = FILTER_PRESETS.find((f) => f.id === tpl.filterId);
    if (foundFilter) applyFilter(foundFilter);
    setMessage(`Applied template "${tpl.name}".`);
  }

  function handleDockToolClick(tool: DockToolId) {
    setActiveDockTool(tool);
    if (img && !isEditing && tool !== "select") {
      setIsEditing(true);
    }
    if (tool === "crop") {
      setActiveTab("borders");
      setMessage("Crop & Ratio mode active.");
    } else if (tool === "ai-brush") {
      setActiveTab("adjust");
      setMessage("AI Brush active: drag on canvas to paint strokes.");
    } else if (tool === "erase") {
      setActiveTab("adjust");
      setMessage("Erase mode active: click a stroke or click Erase All.");
    } else if (tool === "filters") {
      setActiveTab("filters");
    } else if (tool === "text") {
      setActiveTab("text");
      setSelectedLayer("caption");
    } else if (tool === "stickers") {
      setActiveTab("stickers");
      setSelectedLayer("badge");
    } else if (tool === "select") {
      setMessage("Select mode active: drag text or badge overlays on canvas.");
    }
  }

  function handleStagePointerDown(e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
    if (!img) return;
    if (activeDockTool !== "ai-brush") return;
    if (!isEditing) setIsEditing(true);
    const pos = e.target.getStage()?.getPointerPosition();
    if (!pos) return;
    isDrawingRef.current = true;
    const scale = zoomPct / 100;
    const xPos = pos.x / scale;
    const yPos = pos.y / scale;
    setStrokes((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${prev.length}`,
        points: [xPos, yPos],
        color: brushColor,
        strokeWidth: brushSize,
      },
    ]);
  }

  function handleStagePointerMove(e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
    if (!isDrawingRef.current || activeDockTool !== "ai-brush") return;
    const pos = e.target.getStage()?.getPointerPosition();
    if (!pos) return;
    const scale = zoomPct / 100;
    const xPos = pos.x / scale;
    const yPos = pos.y / scale;
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const next = [...prev];
      const last = next[next.length - 1];
      next[next.length - 1] = { ...last, points: [...last.points, xPos, yPos] };
      return next;
    });
  }

  function handleStagePointerUp() {
    isDrawingRef.current = false;
  }

  function downloadPng() {
    const stage = stageRef.current;
    if (!stage) return;
    const dataUrl = stage.toDataURL({ pixelRatio: 2 });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "studio-edit.png";
    link.click();
  }

  async function saveToProject() {
    const stage = stageRef.current;
    if (!stage || !file || !userId || !projectId) return;
    setSaving(true);
    setMessage(null);
    try {
      const blob = await stage.toBlob({ pixelRatio: 1, mimeType: "image/png" });
      const edited = new File([blob], "edit.png", { type: "image/png" });
      const photoPath = await uploadProjectPhoto(userId, projectId, edited);
      const settings: EditorSettings = {
        ratioId,
        borderColor,
        borderSize,
        cornerRadius,
        rotation,
        flipX,
        flipY,
        contrast,
        saturation,
        hue,
        selectedFilter,
        caption,
        captionColor,
        captionFontId,
        captionSizeDelta,
        activeBadge,
        badgeBg,
        badgeScaleDelta,
      };
      await saveEditorSettings(projectId, settings, photoPath);
      setMessage("Saved to project.");
    } catch (error) {
      console.error(error);
      setMessage("Save failed. Check the terminal for details.");
    } finally {
      setSaving(false);
    }
  }

  const { stageWidth, stageHeight, width, height, x, y } = useMemo(() => {
    let sW = STAGE_BASE_W;
    let sH = STAGE_BASE_H;
    const ratioObj = RATIOS.find((r) => r.id === eRatioId);
    if (ratioObj?.ratio) {
      if (ratioObj.ratio >= 1) {
        sW = STAGE_BASE_W;
        sH = Math.round(STAGE_BASE_W / ratioObj.ratio);
      } else {
        sH = STAGE_BASE_H;
        sW = Math.round(STAGE_BASE_H * ratioObj.ratio);
      }
    }
    let iW = 0;
    let iH = 0;
    if (img) {
      const pad = eBorderSize * 2;
      const availW = Math.max(80, sW - pad);
      const availH = Math.max(80, sH - pad);
      const swapped = Math.abs(eRotation % 180) === 90;
      const srcW = swapped ? img.height : img.width;
      const srcH = swapped ? img.width : img.height;
      const scale = Math.min(availW / srcW, availH / srcH);
      iW = img.width * scale;
      iH = img.height * scale;
    }
    return {
      stageWidth: sW,
      stageHeight: sH,
      width: iW,
      height: iH,
      x: sW / 2,
      y: sH / 2,
    };
  }, [img, eRatioId, eBorderSize, eRotation]);

  const activeFont = FONT_OPTIONS.find((f) => f.id === captionFontId) ?? FONT_OPTIONS[0];
  const eCaptionSize = Math.max(12, 24 + eCaptionSizeDelta);
  const resolvedCaptionX = captionX ?? Math.max(24, stageWidth / 2 - 90);
  const resolvedCaptionY = captionY ?? Math.max(24, stageHeight - 56);

  const badgeScale = Math.max(0.7, 1 + eBadgeScaleDelta * 0.05);
  const badgeFontSize = Math.round(13 * badgeScale);
  const badgePadX = Math.round(10 * badgeScale);
  const badgePadY = Math.round(6 * badgeScale);
  const badgeWidth = Math.max(56, ((eBadge ?? "").length * badgeFontSize * 0.62) + badgePadX * 2);
  const badgeHeight = badgeFontSize + badgePadY * 2;
  const resolvedBadgeX = badgeX ?? 24;
  const resolvedBadgeY = badgeY ?? 24;
  const badgeTextColor = badgeBg === "#fef3c7" ? "#111827" : "#ffffff";

  return (
    <div className="flex min-h-screen bg-neutral-100 text-neutral-900">
      <StudioSidebar />

      <div className="flex min-w-0 flex-1 flex-col space-y-5 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-4">
          <div>
            <h2 className="text-base font-semibold text-neutral-900">{projectTitle || "Photo Studio"}</h2>
            <p className="text-xs text-neutral-500">
              {img ? `${Math.round(stageWidth)}×${Math.round(stageHeight)}px · Tool: ${activeDockTool} · Zoom ${zoomPct}%` : "Upload a photo to begin"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50"
            >
              Choose File
            </button>
            {img && !isEditing && (
              <button
                type="button"
                onClick={handleEditClick}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50"
              >
                Edit
              </button>
            )}
            {isEditing && (
              <button
                type="button"
                onClick={handleResetClick}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50"
              >
                Reset
              </button>
            )}
            {userId && projectId && (
              <button
                type="button"
                onClick={saveToProject}
                disabled={!img || saving}
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50 disabled:opacity-40"
              >
                {saving ? "Saving..." : "Save to project"}
              </button>
            )}
            <button
              type="button"
              onClick={downloadPng}
              disabled={!img}
              className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:opacity-40"
            >
              Download PNG
            </button>
          </div>
        </div>

        {/* Primary Tool & Utility Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["select", "Select"],
                ["ai-brush", "AI Brush"],
                ["erase", "Erase"],
                ["crop", "Crop"],
                ["filters", "Filters"],
                ["text", "Text"],
                ["stickers", "Stickers"],
              ] as [DockToolId, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => handleDockToolClick(id)}
                className={`rounded-full px-3 py-1 text-xs font-medium border ${
                  activeDockTool === id
                    ? "border-neutral-900 bg-neutral-900 text-white"
                    : "border-neutral-200 bg-neutral-50 text-neutral-800 hover:bg-neutral-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
            >
              Photo
            </button>
            <button
              type="button"
              onClick={() => {
                if (img && !isEditing) setIsEditing(true);
                setActiveTab("templates");
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                activeTab === "templates"
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              Templates
            </button>
            <button
              type="button"
              onClick={() => {
                if (img && !isEditing) setIsEditing(true);
                setActiveTab("layers");
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                activeTab === "layers"
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              Layers
            </button>
            <button
              type="button"
              onClick={() => {
                if (img && !isEditing) setIsEditing(true);
                setActiveTab("more");
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                activeTab === "more"
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : "border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100"
              }`}
            >
              More
            </button>

            <div className="ml-1 flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs">
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.max(25, z - 10))}
                className="rounded px-1.5 py-0.5 hover:bg-neutral-200"
                aria-label="Zoom out"
              >
                −
              </button>
              <span className="min-w-[38px] text-center">{zoomPct}%</span>
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.min(200, z + 10))}
                className="rounded px-1.5 py-0.5 hover:bg-neutral-200"
                aria-label="Zoom in"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setZoomPct(100)}
                className="rounded px-1.5 py-0.5 font-medium hover:bg-neutral-200"
              >
                Fit
              </button>
            </div>
          </div>
        </div>

        {message && <p className="text-xs text-neutral-600">{message}</p>}

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="flex items-center justify-center overflow-auto rounded-xl border border-neutral-200 bg-neutral-200/60 p-4">
            <div
              style={{
                transform: `scale(${zoomPct / 100})`,
                transformOrigin: "center center",
              }}
              className="inline-block border border-neutral-300 bg-white shadow-xs transition-transform"
            >
              <Stage
                ref={stageRef}
                width={stageWidth}
                height={stageHeight}
                onMouseDown={handleStagePointerDown}
                onMouseMove={handleStagePointerMove}
                onMouseUp={handleStagePointerUp}
                onTouchStart={handleStagePointerDown}
                onTouchMove={handleStagePointerMove}
                onTouchEnd={handleStagePointerUp}
              >
                <Layer>
                  <Rect x={0} y={0} width={stageWidth} height={stageHeight} fill={eBorderColor} />
                  {img && visibleLayers.photo && (
                    <KonvaImage
                      ref={imageRef}
                      image={img}
                      x={x}
                      y={y}
                      width={width}
                      height={height}
                      offsetX={width / 2}
                      offsetY={height / 2}
                      rotation={eRotation}
                      scaleX={eFlipX ? -1 : 1}
                      scaleY={eFlipY ? -1 : 1}
                      cornerRadius={eCornerRadius}
                      onClick={() => setSelectedLayer("photo")}
                    />
                  )}
                  {visibleLayers.brush &&
                    strokes.map((stroke) => (
                      <Line
                        key={stroke.id}
                        points={stroke.points}
                        stroke={stroke.color}
                        strokeWidth={stroke.strokeWidth}
                        tension={0.4}
                        lineCap="round"
                        lineJoin="round"
                        onClick={() => {
                          if (activeDockTool === "erase") {
                            setStrokes((prev) => prev.filter((item) => item.id !== stroke.id));
                          }
                        }}
                      />
                    ))}
                  {eBadge && visibleLayers.badge && (
                    <>
                      <Rect
                        x={resolvedBadgeX}
                        y={resolvedBadgeY}
                        width={badgeWidth}
                        height={badgeHeight}
                        fill={badgeBg}
                        cornerRadius={6}
                        draggable={isEditing && activeDockTool === "select"}
                        onClick={() => setSelectedLayer("badge")}
                        onDragEnd={(e) => {
                          setBadgeX(e.target.x());
                          setBadgeY(e.target.y());
                        }}
                      />
                      <Text
                        text={eBadge}
                        x={resolvedBadgeX + badgePadX}
                        y={resolvedBadgeY + badgePadY}
                        fontSize={badgeFontSize}
                        fontStyle="bold"
                        fill={badgeTextColor}
                        listening={false}
                      />
                    </>
                  )}
                  {eCaption && visibleLayers.caption && (
                    <Text
                      text={eCaption}
                      x={resolvedCaptionX}
                      y={resolvedCaptionY}
                      fontSize={eCaptionSize}
                      fontFamily={activeFont.family}
                      fill={captionColor}
                      draggable={isEditing && activeDockTool === "select"}
                      onClick={() => setSelectedLayer("caption")}
                      onDragEnd={(e) => {
                        setCaptionX(e.target.x());
                        setCaptionY(e.target.y());
                      }}
                    />
                  )}
                </Layer>
              </Stage>
            </div>
          </div>

          <aside className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["borders", "Ratio & Frame"],
                  ["adjust", "Adjust & Brush"],
                  ["filters", "Filters"],
                  ["text", "Text"],
                  ["stickers", "Tags"],
                  ["templates", "Templates"],
                  ["layers", "Layers"],
                  ["more", "More"],
                ] as [InspectorTab, string][]
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => {
                    if (img && !isEditing) setIsEditing(true);
                    setActiveTab(tabId);
                  }}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    activeTab === tabId
                      ? "bg-neutral-900 text-white"
                      : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "borders" && (
              <div className="space-y-4">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-neutral-600">Aspect Ratio</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {RATIOS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          if (img && !isEditing) setIsEditing(true);
                          setRatioId(r.id);
                        }}
                        className={`rounded-lg border p-2 text-left text-xs ${
                          ratioId === r.id
                            ? "border-neutral-900 bg-neutral-900 text-white"
                            : "border-neutral-200 hover:bg-neutral-50"
                        }`}
                      >
                        <div className="font-semibold">{r.label}</div>
                        <div className="text-[10px] opacity-75">{r.sublabel}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-neutral-600">Frame Color</p>
                  <div className="flex flex-wrap gap-1.5">
                    {BORDER_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => {
                          if (img && !isEditing) setIsEditing(true);
                          setBorderColor(swatch);
                        }}
                        style={{ backgroundColor: swatch }}
                        className={`h-6 w-6 rounded-full border ${
                          borderColor === swatch ? "ring-2 ring-neutral-900 ring-offset-1" : "border-neutral-300"
                        }`}
                        aria-label={swatch}
                      />
                    ))}
                  </div>
                </div>
                <label className="block text-xs text-neutral-700">
                  <span>Border: {borderSize}px</span>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    value={borderSize}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setBorderSize(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs text-neutral-700">
                  <span>Corner radius: {cornerRadius}px</span>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    value={cornerRadius}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setCornerRadius(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
              </div>
            )}

            {activeTab === "adjust" && (
              <div className="space-y-3">
                <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-700">Brush ({strokes.length} strokes)</span>
                    <button
                      type="button"
                      onClick={() => setStrokes([])}
                      className="rounded border border-neutral-300 bg-white px-2 py-0.5 text-[11px] hover:bg-neutral-100"
                    >
                      Clear Brush
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-neutral-600">Color</span>
                    <input
                      type="color"
                      value={brushColor}
                      onChange={(e) => setBrushColor(e.target.value)}
                      className="h-6 w-9 cursor-pointer rounded border border-neutral-200"
                    />
                    <span className="ml-2 text-xs text-neutral-600">Size: {brushSize}px</span>
                    <input
                      type="range"
                      min={2}
                      max={32}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-24"
                    />
                  </div>
                </div>
                <label className="block text-xs text-neutral-700">
                  <span>Contrast: {contrast}</span>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={contrast}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setContrast(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs text-neutral-700">
                  <span>Saturation: {saturation.toFixed(2)}</span>
                  <input
                    type="range"
                    min={-1}
                    max={2}
                    step={0.05}
                    value={saturation}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setSaturation(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs text-neutral-700">
                  <span>Hue: {hue}°</span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={hue}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setHue(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs text-neutral-700">
                  <span>Rotation: {rotation}°</span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={rotation}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setRotation(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (img && !isEditing) setIsEditing(true);
                      setFlipX((v) => !v);
                    }}
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50"
                  >
                    Flip X
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (img && !isEditing) setIsEditing(true);
                      setFlipY((v) => !v);
                    }}
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium hover:bg-neutral-50"
                  >
                    Flip Y
                  </button>
                </div>
              </div>
            )}

            {activeTab === "filters" && (
              <div className="flex flex-wrap gap-2">
                {FILTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      if (img && !isEditing) setIsEditing(true);
                      applyFilter(preset);
                    }}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                      selectedFilter === preset.id
                        ? "border-neutral-900 bg-neutral-900 text-white"
                        : "border-neutral-200 hover:bg-neutral-50"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}

            {activeTab === "text" && (
              <div className="space-y-3">
                <input
                  type="text"
                  value={caption}
                  placeholder="Caption text..."
                  onChange={(e) => {
                    if (img && !isEditing) setIsEditing(true);
                    setCaption(e.target.value);
                  }}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-xs"
                />
                <select
                  value={captionFontId}
                  onChange={(e) => setCaptionFontId(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-600">Color</span>
                  <input
                    type="color"
                    value={captionColor}
                    onChange={(e) => setCaptionColor(e.target.value)}
                    className="h-7 w-10 cursor-pointer rounded border border-neutral-200"
                  />
                </div>
                <label className="block text-xs text-neutral-700">
                  <span>Size delta: {captionSizeDelta}px</span>
                  <input
                    type="range"
                    min={-12}
                    max={36}
                    value={captionSizeDelta}
                    onChange={(e) => setCaptionSizeDelta(Number(e.target.value))}
                    className="mt-1 w-full"
                  />
                </label>
              </div>
            )}

            {activeTab === "stickers" && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {BADGE_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        if (img && !isEditing) setIsEditing(true);
                        setActiveBadge(activeBadge === tag ? null : tag);
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                        activeBadge === tag
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-200 hover:bg-neutral-50"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {BADGE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setBadgeBg(c)}
                      style={{ backgroundColor: c }}
                      className={`h-6 w-6 rounded-full border ${
                        badgeBg === c ? "ring-2 ring-neutral-900 ring-offset-1" : "border-neutral-300"
                      }`}
                      aria-label={c}
                    />
                  ))}
                </div>
                <label className="block text-xs text-neutral-700">
                  <span>Tag scale: {badgeScaleDelta}</span>
                  <input
                    type="range"
                    min={-4}
                    max={8}
                    value={badgeScaleDelta}
                    onChange={(e) => setBadgeScaleDelta(Number(e.target.value))}
                    className="mt-1 w-full"
                  />
                </label>
              </div>
            )}

            {activeTab === "templates" && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-neutral-600">Studio Presets</p>
                {TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="flex w-full items-center justify-between rounded-lg border border-neutral-200 px-3 py-2 text-left text-xs hover:bg-neutral-50"
                  >
                    <div>
                      <div className="font-semibold text-neutral-900">{tpl.name}</div>
                      <div className="text-[11px] text-neutral-500">Ratio: {tpl.ratioId} · Filter: {tpl.filterId}</div>
                    </div>
                    <span className="rounded bg-neutral-900 px-2 py-0.5 text-[10px] font-medium text-white">Apply</span>
                  </button>
                ))}
              </div>
            )}

            {activeTab === "layers" && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-neutral-600">Canvas Layers</p>
                {(
                  [
                    ["badge", "Sticker Badge"],
                    ["caption", "Caption Text"],
                    ["brush", `Brush Strokes (${strokes.length})`],
                    ["photo", "Main Photo"],
                  ] as [LayerKey, string][]
                ).map(([key, label]) => (
                  <div
                    key={key}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                      selectedLayer === key ? "border-neutral-900 bg-neutral-50" : "border-neutral-200"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedLayer(key)}
                      className="font-medium text-neutral-800"
                    >
                      {label}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleLayers((prev) => ({ ...prev, [key]: !prev[key] }))
                      }
                      className="rounded border border-neutral-300 px-2 py-0.5 text-[11px] hover:bg-neutral-100"
                    >
                      {visibleLayers[key] ? "Visible" : "Hidden"}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === "more" && (
              <div className="space-y-2 text-xs">
                <p className="font-semibold text-neutral-600">Quick Actions</p>
                <button
                  type="button"
                  onClick={() => {
                    setCaptionX(null);
                    setCaptionY(null);
                    setBadgeX(null);
                    setBadgeY(null);
                    setMessage("Centered overlays on canvas.");
                  }}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-left font-medium hover:bg-neutral-50"
                >
                  Center Text & Badge Overlays
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStrokes([]);
                    setMessage("Cleared all brush strokes.");
                  }}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-left font-medium hover:bg-neutral-50"
                >
                  Clear All Brush Strokes
                </button>
                <button
                  type="button"
                  onClick={handleResetClick}
                  className="w-full rounded-lg border border-red-200 bg-red-50/50 px-3 py-2 text-left font-medium text-red-700 hover:bg-red-50"
                >
                  Reset All Canvas Changes
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
