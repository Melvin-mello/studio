"use client";
import { getPresetPrompt } from "./preset-prompts";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Stage, Layer, Image as KonvaImage, Rect, Text, Line } from "react-konva";
import Konva from "konva";
import StudioSidebar from "@/components/dashboard/studio-sidebar";
import EditorAssistant from "./editor-assistant";
import { uploadProjectPhoto, saveEditorSettings, type EditorSettings } from "@/lib/storage/project-photos";
import { makeAdjustFilter, hasAdjustments, type AdjustParams } from "@/components/editor/adjust-filter";

const STAGE_BASE_W = 360;
const STAGE_BASE_H = 320;
const CANVAS_BLEED = 48;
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


function eraseFromStrokes(
  prevStrokes: BrushStroke[],
  px: number,
  py: number,
  radius: number
): BrushStroke[] {
  const rSq = radius * radius;
  const next: BrushStroke[] = [];
  for (const stroke of prevStrokes) {
    let currentSegment: number[] = [];
    for (let i = 0; i < stroke.points.length; i += 2) {
      const x = stroke.points[i];
      const y = stroke.points[i + 1];
      const dx = x - px;
      const dy = y - py;
      const hit = dx * dx + dy * dy <= rSq;
      if (!hit) {
        currentSegment.push(x, y);
      } else if (currentSegment.length >= 4) {
        next.push({
          ...stroke,
          id: stroke.id + "-" + i + "-" + Math.random().toString(36).slice(2, 6),
          points: currentSegment,
        });
        currentSegment = [];
      } else {
        currentSegment = [];
      }
    }
    if (currentSegment.length >= 4) {
      next.push({
        ...stroke,
        id: stroke.id + "-end-" + Math.random().toString(36).slice(2, 6),
        points: currentSegment,
      });
    }
  }
  return next;
}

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
  embedded?: boolean;
};

export default function PhotoCanvas({
  userId,
  projectId,
  projectTitle,
  presetMode,
  initialSettings,
  initialPhotoUrl,
  embedded = false,
}: PhotoCanvasProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<InspectorTab>("borders");
  const [activeDockTool, setActiveDockTool] = useState<DockToolId>("select");
  const [photoOffsetX, setPhotoOffsetX] = useState(0);
  const [photoOffsetY, setPhotoOffsetY] = useState(0);
  const pinchDistRef = useRef<number | null>(null);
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
  const [brightness, setBrightness] = useState(0);
  const [exposure, setExposure] = useState(0);
  const [highlights, setHighlights] = useState(0);
  const [shadows, setShadows] = useState(0);
  const [temperature, setTemperature] = useState(0);
  const [sharpness, setSharpness] = useState(0);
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

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiEditing, setAiEditing] = useState(false);
  const [aiProvider, setAiProvider] = useState<"gemini" | "huggingface">("gemini");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function getSourceImageForAi(): Promise<{ imageBase64: string; mimeType: string } | null> {
    if (url && url.startsWith("data:")) {
      const match = url.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        return { mimeType: match[1], imageBase64: url };
      }
    }
    if (url && !url.startsWith("blob:")) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          const blob = await res.blob();
          const mimeType = blob.type || "image/png";
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.onerror = () => reject(new Error("Failed to read image"));
            reader.readAsDataURL(blob);
          });
          if (dataUrl) return { imageBase64: dataUrl, mimeType };
        }
      } catch {
        // fallback below
      }
    }
    if (img) {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width || STAGE_BASE_W;
      canvas.height = img.naturalHeight || img.height || STAGE_BASE_H;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return {
          imageBase64: canvas.toDataURL("image/png"),
          mimeType: "image/png",
        };
      }
    }
    if (stageRef.current) {
      const dataUrl = stageRef.current.toDataURL({ pixelRatio: 1 });
      if (dataUrl) {
        return { imageBase64: dataUrl, mimeType: "image/png" };
      }
    }
    return null;
  }

  async function handleAiEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runAiEdit(aiPrompt);
  }

  async function runAiEdit(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || aiEditing) return;

    setAiEditing(true);
    setMessage("Editing image with AI...");

    try {
      const source = await getSourceImageForAi();
      if (!source) {
        setMessage("Load or select an image first before using AI edit.");
        return;
      }

      const selectedRatio = RATIOS.find((r) => r.id === ratioId);
      const aspectRatioParam =
        selectedRatio && selectedRatio.ratio
          ? selectedRatio.label.includes(":")
            ? selectedRatio.label
            : undefined
          : undefined;

      const res = await fetch("/api/ai-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          imageBase64: source.imageBase64,
          mimeType: source.mimeType,
          provider: aiProvider,
          ...(aspectRatioParam ? { aspectRatio: aspectRatioParam } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.imageUrl) {
        throw new Error(data?.error || "AI edit failed");
      }

      const nextUrl: string = data.imageUrl;
      setUrl(nextUrl);
      setIsEditing(true);
      setAiPrompt("");

      const loadedImg = new Image();
      loadedImg.crossOrigin = "anonymous";
      loadedImg.onload = () => {
        setImg(loadedImg);
        setMessage("AI edit applied.");
      };
      loadedImg.onerror = () => {
        setMessage("AI edit applied.");
      };
      loadedImg.src = nextUrl;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "AI edit failed";
      setMessage(msg);
    } finally {
      setAiEditing(false);
    }
  }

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
      setBrightness(initialSettings.brightness ?? 0);
      setExposure(initialSettings.exposure ?? 0);
      setHighlights(initialSettings.highlights ?? 0);
      setShadows(initialSettings.shadows ?? 0);
      setTemperature(initialSettings.temperature ?? 0);
      setSharpness(initialSettings.sharpness ?? 0);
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
        (initialSettings.brightness ?? 0) !== 0 ||
        (initialSettings.exposure ?? 0) !== 0 ||
        (initialSettings.highlights ?? 0) !== 0 ||
        (initialSettings.shadows ?? 0) !== 0 ||
        (initialSettings.temperature ?? 0) !== 0 ||
        (initialSettings.sharpness ?? 0) !== 0 ||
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
  const eBrightness = isEditing ? brightness : 0;
  const eExposure = isEditing ? exposure : 0;
  const eHighlights = isEditing ? highlights : 0;
  const eShadows = isEditing ? shadows : 0;
  const eTemperature = isEditing ? temperature : 0;
  const eSharpness = isEditing ? sharpness : 0;
  const eCaption = isEditing ? caption : "";
  const eCaptionSizeDelta = isEditing ? captionSizeDelta : 0;
  const eBadge = isEditing ? activeBadge : null;
  const eBadgeScaleDelta = isEditing ? badgeScaleDelta : 0;

  useEffect(() => {
    const node = imageRef.current;
    if (!node || !img) return;

    node.clearCache();
    const params: AdjustParams = {
      brightness: eBrightness,
      exposure: eExposure,
      contrast: eContrast,
      highlights: eHighlights,
      shadows: eShadows,
      temperature: eTemperature,
      saturation: eSaturation,
      hue: eHue,
      sharpness: eSharpness,
    };
    if (!hasAdjustments(params)) {
      node.filters([]);
      node.getLayer()?.batchDraw();
      return;
    }
    node.filters([makeAdjustFilter(params)]);
    node.cache();
    node.getLayer()?.batchDraw();
  }, [img, isEditing, eRatioId, eBorderSize, eCornerRadius, eRotation, eFlipX, eFlipY, eContrast, eSaturation, eHue, eBrightness, eExposure, eHighlights, eShadows, eTemperature, eSharpness]);

  function resetState() {
    setBrightness(0);
    setExposure(0);
    setHighlights(0);
    setShadows(0);
    setTemperature(0);
    setSharpness(0);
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
    setBrightness(0);
    setExposure(0);
    setHighlights(0);
    setShadows(0);
    setTemperature(0);
    setSharpness(0);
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
      setMessage("Select cursor active: drag the photo or overlays inside the canvas.");
    }
  }

  function handleStagePointerDown(e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
    if (!img) return;
    if (activeDockTool !== "ai-brush" && activeDockTool !== "erase") return;
    if (!isEditing) setIsEditing(true);
    const pos = e.target.getStage()?.getPointerPosition();
    if (!pos) return;
    isDrawingRef.current = true;
    const scale = zoomPct / 100;
    const xPos = pos.x / scale;
    const yPos = pos.y / scale;
    if (activeDockTool === "erase") {
      const eraseRadius = Math.max(14, brushSize * 1.5) / scale;
      setStrokes((prev) => eraseFromStrokes(prev, xPos, yPos, eraseRadius));
      return;
    }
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
    if (!isDrawingRef.current || (activeDockTool !== "ai-brush" && activeDockTool !== "erase")) return;
    const pos = e.target.getStage()?.getPointerPosition();
    if (!pos) return;
    const scale = zoomPct / 100;
    const xPos = pos.x / scale;
    const yPos = pos.y / scale;
    if (activeDockTool === "erase") {
      const eraseRadius = Math.max(14, brushSize * 1.5) / scale;
      setStrokes((prev) => eraseFromStrokes(prev, xPos, yPos, eraseRadius));
      return;
    }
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
    if (!stage || !img) return;
    const node = imageRef.current;
    const MAX_SIDE = 4096;
    const wanted = Math.max(1, img.width / Math.max(1, width));
    const ratio = Math.max(1, Math.min(wanted, MAX_SIDE / Math.max(stageWidth, stageHeight)));
    const oldScaleX = stage.scaleX();
    const oldScaleY = stage.scaleY();
    const hasFilter = Boolean(node && node.filters() && node.filters().length > 0);
    try {
      stage.scale({ x: 1, y: 1 });
      if (node && hasFilter) {
        node.clearCache();
        node.cache({ pixelRatio: ratio });
      }
      const dataUrl = stage.toDataURL({
        x: CANVAS_BLEED,
        y: CANVAS_BLEED,
        width: stageWidth,
        height: stageHeight,
        pixelRatio: ratio,
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = "studio-edit.png";
      link.click();
      setMessage("Downloaded " + Math.round(stageWidth * ratio) + "x" + Math.round(stageHeight * ratio) + "px.");
    } catch (e) {
      setMessage("Download failed: " + (e instanceof Error ? e.message : String(e)));
    } finally {
      stage.scale({ x: oldScaleX, y: oldScaleY });
      if (node && hasFilter) {
        node.clearCache();
        node.cache();
      }
      stage.batchDraw();
    }
  }

  async function saveToProject() {
    const stage = stageRef.current;
    if (!stage || !file) return;
    if (!userId) {
      setMessage("Sign in to save.");
      return;
    }
    if (!projectId) {
      setMessage("Open a project from the Projects page to save.");
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      let photoPath = `${userId}/${projectId}/original.png`;
      if (url && (url.startsWith("data:") || url.startsWith("blob:"))) {
        const source = await (await fetch(url)).blob();
        photoPath = await uploadProjectPhoto(userId, projectId, source);
      }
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
        brightness,
        exposure,
        highlights,
        shadows,
        temperature,
        sharpness,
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

  const { stageWidth, stageHeight, outerWidth, outerHeight, width, height, x, y } = useMemo(() => {
    let sW = STAGE_BASE_W;
    let sH = STAGE_BASE_H;
    const ratioObj = RATIOS.find((r) => r.id === eRatioId);
    if (img) {
      const swapped = Math.abs(eRotation % 180) === 90;
      const srcW = swapped ? img.height : img.width;
      const srcH = swapped ? img.width : img.height;
      const maxW = STAGE_BASE_W;
      const maxH = STAGE_BASE_H;
      const baseScale = Math.min(maxW / srcW, maxH / srcH);
      const pad = eBorderSize * 2;
      sW = Math.max(80, Math.round(srcW * baseScale + pad));
      sH = Math.max(80, Math.round(srcH * baseScale + pad));
      if (ratioObj?.ratio) {
        if (ratioObj.ratio >= 1) {
          sW = Math.max(80, Math.round(sH * ratioObj.ratio));
        } else {
          sH = Math.max(80, Math.round(sW / ratioObj.ratio));
        }
      }
    } else if (ratioObj?.ratio) {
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
      outerWidth: sW + CANVAS_BLEED * 2,
      outerHeight: sH + CANVAS_BLEED * 2,
      width: iW,
      height: iH,
      x: CANVAS_BLEED + sW / 2 + photoOffsetX,
      y: CANVAS_BLEED + sH / 2 + photoOffsetY,
    };
  }, [img, eRatioId, eBorderSize, eRotation, photoOffsetX, photoOffsetY]);

  function alignPhoto(mode: "center" | "left" | "right" | "top" | "bottom") {
    const baseCenterX = CANVAS_BLEED + stageWidth / 2;
    const baseCenterY = CANVAS_BLEED + stageHeight / 2;
    const halfW = width / 2;
    const halfH = height / 2;
    let targetX = baseCenterX;
    let targetY = baseCenterY;

    if (mode === "left") targetX = CANVAS_BLEED + halfW;
    if (mode === "right") targetX = CANVAS_BLEED + stageWidth - halfW;
    if (mode === "top") targetY = CANVAS_BLEED + halfH;
    if (mode === "bottom") targetY = CANVAS_BLEED + stageHeight - halfH;

    setPhotoOffsetX(targetX - baseCenterX);
    setPhotoOffsetY(targetY - baseCenterY);
    setSelectedLayer("photo");
    if (img && !isEditing) setIsEditing(true);
    setMessage(`Photo aligned: ${mode}.`);
  }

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

  const [isMobileView, setIsMobileView] = useState<boolean>(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState<boolean>(false);

  function takeSnapshot() {
    return {
      url, img, photoOffsetX, photoOffsetY, ratioId, borderColor, borderSize, cornerRadius,
      rotation, flipX, flipY, contrast, saturation, hue, brightness, exposure, highlights,
      shadows, temperature, sharpness, selectedFilter, strokes, caption, captionColor,
      captionFontId, captionSizeDelta, captionX, captionY, activeBadge, badgeBg,
      badgeScaleDelta, badgeX, badgeY, visibleLayers,
    };
  }
  type EditSnap = ReturnType<typeof takeSnapshot>;
  const settledRef = useRef<{ snap: EditSnap; thumb: string | null } | null>(null);
  const [beforeList, setBeforeList] = useState<{ id: number; snap: EditSnap; thumb: string | null }[]>([]);
  const beforeIdRef = useRef(0);
  const stripRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stripRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [beforeList.length]);

  useEffect(() => {
    if (!img) return;
    if (settledRef.current) {
      const item = settledRef.current;
      settledRef.current = null;
      beforeIdRef.current += 1;
      const id = beforeIdRef.current;
      setBeforeList((list) => [...list, { id, snap: item.snap, thumb: item.thumb }].slice(-20));
    }
    const timer = window.setTimeout(() => {
      let thumb: string | null = null;
      try {
        thumb = stageRef.current ? stageRef.current.toDataURL({ pixelRatio: 0.25 }) : null;
      } catch {
        thumb = null;
      }
      settledRef.current = { snap: takeSnapshot(), thumb };
    }, 600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, photoOffsetX, photoOffsetY, ratioId, borderColor, borderSize, cornerRadius, rotation, flipX, flipY, contrast, saturation, hue, brightness, exposure, highlights, shadows, temperature, sharpness, selectedFilter, strokes, caption, captionColor, captionFontId, captionSizeDelta, captionX, captionY, activeBadge, badgeBg, badgeScaleDelta, badgeX, badgeY, visibleLayers]);

  function restoreSnap(v: EditSnap) {
    settledRef.current = null;
    setUrl(v.url); setImg(v.img);
    setPhotoOffsetX(v.photoOffsetX); setPhotoOffsetY(v.photoOffsetY);
    setRatioId(v.ratioId); setBorderColor(v.borderColor); setBorderSize(v.borderSize);
    setCornerRadius(v.cornerRadius); setRotation(v.rotation); setFlipX(v.flipX); setFlipY(v.flipY);
    setContrast(v.contrast); setSaturation(v.saturation); setHue(v.hue); setBrightness(v.brightness);
    setExposure(v.exposure); setHighlights(v.highlights); setShadows(v.shadows);
    setTemperature(v.temperature); setSharpness(v.sharpness); setSelectedFilter(v.selectedFilter);
    setStrokes(v.strokes); setCaption(v.caption); setCaptionColor(v.captionColor);
    setCaptionFontId(v.captionFontId); setCaptionSizeDelta(v.captionSizeDelta);
    setCaptionX(v.captionX); setCaptionY(v.captionY); setActiveBadge(v.activeBadge);
    setBadgeBg(v.badgeBg); setBadgeScaleDelta(v.badgeScaleDelta); setBadgeX(v.badgeX);
    setBadgeY(v.badgeY); setVisibleLayers(v.visibleLayers);
    setMessage("Restored an earlier version of the photo.");
  }
  useEffect(() => {
    const syncViewport = () => setIsMobileView(window.innerWidth < 1024);
    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  return (
    <div style={!embedded ? { backgroundColor: "#1c0d0d", backgroundImage: "radial-gradient(circle at top, #341717, #1c0d0d 58%, #120808)" } : undefined} className={embedded ? "flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#1c0d0d] text-white" : "flex h-dvh min-h-0 w-full flex-col overflow-hidden px-2 py-2 text-white sm:px-4 sm:py-3"}>
      {!embedded && <StudioSidebar />}

      <div className="flex w-full min-w-0 shrink-0 flex-col gap-4 pb-4">
        <div className="flex shrink-0 flex-nowrap items-center justify-between gap-3 overflow-x-auto rounded-2xl border border-white/10 bg-[#261111]/85 px-3 py-2 text-white backdrop-blur-md sm:flex-wrap sm:overflow-visible sm:px-4 sm:py-3">
          <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
            <h2 className="text-sm font-semibold text-white sm:text-base">{projectTitle || "Photo Studio"}</h2>
            <span className="hidden text-xs text-white/80 sm:inline">
              {img ? `${Math.round(stageWidth)}×${Math.round(stageHeight)}px · Tool: ${activeDockTool} · Zoom ${zoomPct}%` : "Upload a photo to begin"}
            </span>
        </div>
<div className="flex shrink-0 flex-nowrap items-center gap-2 sm:flex-wrap">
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
              className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15"
            >
              Choose File
            </button>
            {img && !isEditing && (
              <button
                type="button"
                onClick={handleEditClick}
                className="hidden rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15 sm:inline-flex"
              >
                Edit
              </button>
            )}
            {isEditing && (
              <button
                type="button"
                onClick={handleResetClick}
                className="hidden rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15 sm:inline-flex"
              >
                Reset
              </button>
            )}
            {userId && projectId && (
              <button
                type="button"
                onClick={saveToProject}
                disabled={!img || saving}
                className="inline-flex rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15 disabled:opacity-40"
              >
                {saving ? "Saving..." : "Save to project"}
              </button>
            )}
            <button
              type="button"
              onClick={downloadPng}
              disabled={!img}
              className="rounded-full bg-[#4a2323] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5a2b2b] disabled:opacity-40"
            >
              Download PNG
            </button>
          </div>
        </div>


        
        </div>
        <div className="flex h-full min-h-0 w-full flex-1 flex-col gap-4 lg:grid lg:grid-cols-[1fr_260px]">
          <div className="relative flex h-full min-h-0 w-full min-w-0 flex-1 items-center justify-center overflow-auto rounded-xl border border-neutral-200 bg-neutral-200/60 p-4 sm:p-6">
            <div className="absolute left-1/2 top-2.5 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-neutral-300 bg-neutral-900 px-3 py-1 text-xs font-semibold text-white shadow-sm">
              <button type="button" onClick={() => setZoomPct((z) => Math.max(25, z - 10))} className="px-1 font-medium">−</button>
              <span className="min-w-[38px] text-center">{zoomPct}%</span>
              <button type="button" onClick={() => setZoomPct((z) => Math.min(200, z + 10))} className="px-1 font-medium">+</button>
              <button type="button" onClick={() => setZoomPct(100)} className="ml-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/25">Fit</button>
            </div>
            <div className="relative inline-block">
              {activeDockTool === "select" && img && (
                <div
                  style={{
                    left: `calc(50% + ${photoOffsetX * (zoomPct / 100)}px)`,
                    top: `calc(50% + ${photoOffsetY * (zoomPct / 100)}px)`,
                  }}
                  className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-neutral-900 bg-white/95 px-2 py-0.5 text-[11px] font-medium text-neutral-900 shadow-sm"
                >
                  ↖ Drag
                </div>
              )}
              <div
              style={{
                transform: `scale(${(zoomPct / 100) * (isMobileView ? Math.min(1, 340 / Math.max(1, outerWidth)) : 1)})`,
                transformOrigin: "center center",
              }}
              className="inline-block overflow-visible transition-transform"
            >
              <Stage
                ref={stageRef}
                width={Math.round(outerWidth * (zoomPct / 100))}
                height={Math.round(outerHeight * (zoomPct / 100))}
                scaleX={zoomPct / 100}
                scaleY={zoomPct / 100}
                onMouseDown={handleStagePointerDown}
                onMouseMove={handleStagePointerMove}
                onMouseUp={handleStagePointerUp}
                onTouchStart={handleStagePointerDown}
                onTouchMove={(e) => {
                  const touches = e.evt.touches;
                  if (touches && touches.length === 2) {
                    e.evt.preventDefault();
                    const dx = touches[0].clientX - touches[1].clientX;
                    const dy = touches[0].clientY - touches[1].clientY;
                    const dist = Math.hypot(dx, dy);
                    if (pinchDistRef.current && pinchDistRef.current > 0) {
                      const ratio = dist / pinchDistRef.current;
                      setZoomPct((prev) => Math.min(400, Math.max(25, Math.round(prev * ratio))));
                    }
                    pinchDistRef.current = dist;
                    return;
                  }
                  pinchDistRef.current = null;
                  handleStagePointerMove(e);
                }}
                onTouchEnd={(e) => {
                  pinchDistRef.current = null;
                  handleStagePointerUp();
                }}
              >
                <Layer>
                  {(!img || activeDockTool === "select") && (
                    <Rect x={CANVAS_BLEED} y={CANVAS_BLEED} width={stageWidth} height={stageHeight} fill={eBorderColor} stroke="#d4d4d4" strokeWidth={1} />
                  )}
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
                      draggable={activeDockTool === "select"}
                      onClick={() => setSelectedLayer("photo")}
                      onDragStart={() => {
                        if (!isEditing) setIsEditing(true);
                        setSelectedLayer("photo");
                      }}
                      onDragEnd={(e) => {
                        setPhotoOffsetX(e.target.x() - (CANVAS_BLEED + stageWidth / 2));
                        setPhotoOffsetY(e.target.y() - (CANVAS_BLEED + stageHeight / 2));
                      }}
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
          </div>

          <aside className={`${mobilePanelOpen ? "block" : "hidden"} max-h-[34vh] min-h-0 space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-[#261111]/85 p-3 text-white backdrop-blur-md sm:p-4 lg:block lg:max-h-none lg:overflow-visible lg:space-y-4`}>
            <div className="flex items-center justify-between lg:hidden">
              <span className="text-xs font-semibold text-white">Tool Options</span>
              <button type="button" onClick={() => setMobilePanelOpen(false)} className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-700">Done</button>
            </div>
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
                      : "bg-neutral-100 text-neutral-700 hover:bg-white/15"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "borders" && (
              <div className="space-y-4">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-white">Aspect Ratio</p>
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
                  <p className="mb-1.5 text-xs font-semibold text-white">Frame Color</p>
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
                <label className="block text-xs font-medium text-white">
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
                <label className="block text-xs font-medium text-white">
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
                    <span className="text-xs font-semibold text-white">Brush ({strokes.length} strokes)</span>
                    <button
                      type="button"
                      onClick={() => setStrokes([])}
                      className="rounded border border-neutral-300 bg-white px-2 py-0.5 text-[11px] hover:bg-neutral-100"
                    >
                      Clear Brush
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white">Color</span>
                    <input
                      type="color"
                      value={brushColor}
                      onChange={(e) => setBrushColor(e.target.value)}
                      className="h-6 w-9 cursor-pointer rounded border border-neutral-200"
                    />
                    <span className="ml-2 text-xs text-white">Size: {brushSize}px</span>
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
                <label className="block text-xs font-medium text-white">
                  <span>Brightness: {brightness}</span>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={brightness}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setBrightness(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs font-medium text-white">
                  <span>Exposure: {exposure}</span>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={exposure}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setExposure(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs font-medium text-white">
                  <span>Highlights: {highlights}</span>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={highlights}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setHighlights(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs font-medium text-white">
                  <span>Shadows: {shadows}</span>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={shadows}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setShadows(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs font-medium text-white">
                  <span>Temperature: {temperature}</span>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={temperature}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setTemperature(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs font-medium text-white">
                  <span>Sharpness: {sharpness}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sharpness}
                    onChange={(e) => {
                      if (img && !isEditing) setIsEditing(true);
                      setSharpness(Number(e.target.value));
                    }}
                    className="mt-1 w-full"
                  />
                </label>
                <label className="block text-xs font-medium text-white">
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
                <label className="block text-xs font-medium text-white">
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
                <label className="block text-xs font-medium text-white">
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
                <label className="block text-xs font-medium text-white">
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
                <div>
                <div className="mb-1.5 text-xs font-semibold text-white">Flip &amp; Mirror</div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (img && !isEditing) setIsEditing(true);
                      setFlipX((v) => !v);
                    }}
                    className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15"
                  >
                    Flip X
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (img && !isEditing) setIsEditing(true);
                      setFlipY((v) => !v);
                    }}
                    className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15"
                  >
                    Flip Y
                  </button>
                </div>
              </div>

                </div>
              )}
            {activeTab === "filters" && (
              <div className="space-y-2">
              <div className="text-xs font-medium text-white">Filter Presets</div>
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
            </div>
          )}

            {activeTab === "text" && (
              <div className="space-y-3">
                <label className="block text-xs font-medium text-white">
                <span>Caption Text</span>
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
                </label>
              <label className="block text-xs font-medium text-white">
                <span>Font Style</span>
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
                </label>
              <div className="flex items-center gap-2">
                  <span className="text-xs text-white">Color</span>
                  <input
                    type="color"
                    value={captionColor}
                    onChange={(e) => setCaptionColor(e.target.value)}
                    className="h-7 w-10 cursor-pointer rounded border border-neutral-200"
                  />
                </div>
                <label className="block text-xs font-medium text-white">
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
                <div>
                <div className="mb-1.5 text-xs font-semibold text-white">Tag Label</div>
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
              </div>
              <div>
                <div className="mb-1.5 text-xs font-semibold text-white">Tag Color</div>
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
                <label className="block text-xs font-medium text-white">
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
              </div>
              )}

            {activeTab === "templates" && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-white">Studio Presets</p>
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
                <p className="text-xs font-semibold text-white">Canvas Layers</p>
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
                <p className="font-semibold text-white">Quick Actions</p>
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
        
        {presetMode && getPresetPrompt(presetMode) && (
          <div className="relative z-20 flex w-full justify-center px-1 pb-2">
            <button
              type="button"
              onClick={() => runAiEdit(getPresetPrompt(presetMode)?.prompt ?? "")}
              disabled={aiEditing || url === null}
              className="rounded-full border border-white/15 bg-white/15 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-white/25 disabled:opacity-50"
            >
              {aiEditing ? "Applying..." : `Apply ${getPresetPrompt(presetMode)?.label}`}
            </button>
          </div>
        )}

        {/* AI Prompt Box directly above the bottom toolbar */}
        <div className="relative z-20 flex w-full justify-center px-1">
          <form
            onSubmit={handleAiEditSubmit}
            className="flex w-full max-w-2xl items-center justify-between gap-2 rounded-full border border-white/10 bg-[#2c1515]/90 px-3.5 py-2 text-white shadow-xl backdrop-blur-md"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={aiEditing}
                aria-label="Upload reference or source photo"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-stone-200 transition hover:bg-white/10 disabled:opacity-40"
              >
                +
              </button>
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={aiEditing ? "Applying AI edit..." : "Describe an edit"}
                disabled={aiEditing}
                aria-label="Describe an edit"
                className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/75 focus:outline-none"
              />
            </div>
            <select
              value={aiProvider}
              onChange={(e) => setAiProvider(e.target.value as "gemini" | "huggingface")}
              disabled={aiEditing}
              aria-label="AI model provider"
              className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-medium text-white focus:outline-none"
            >
              <option value="gemini" className="bg-[#231010] text-white">Gemini</option>
              <option value="huggingface" className="bg-[#231010] text-white">Hugging Face</option>
            </select>
            <button
              type="submit"
              disabled={aiEditing || !aiPrompt.trim()}
              aria-label="Send edit specification"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                aiPrompt.trim() && !aiEditing
                  ? "bg-white/20 text-white hover:bg-white/30"
                  : "bg-white/10 text-stone-400"
              }`}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 19V5" />
                <path d="M5 12l7-7 7 7" />
              </svg>
            </button>
          </form>
        </div>

        {/* Primary Tool & Utility Buttons */}
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-[#261111]/85 px-3 py-2 text-white backdrop-blur-md lg:flex-wrap lg:justify-between lg:overflow-visible lg:px-4 lg:py-2.5">
        <div className="flex shrink-0 flex-nowrap items-center gap-1.5 sm:flex-wrap">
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
                onClick={() => {
    handleDockToolClick(id);
    if (img && !isEditing) setIsEditing(true);
    const tabMap: Partial<Record<DockToolId, InspectorTab>> = {
      stickers: "stickers",
      text: "text",
      filters: "filters",
      "ai-brush": "adjust",
      erase: "adjust",
      crop: "borders",
    };
    const nextTab = tabMap[id];
    if (nextTab) setActiveTab(nextTab);
    setMobilePanelOpen(true);
  }}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium border ${
                  activeDockTool === id
                    ? "border-white/25 bg-[#472121] text-white"
                    : "border-white/10 bg-white/10 text-white hover:bg-white/15"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
<div className="flex shrink-0 flex-nowrap items-center gap-1.5 sm:flex-wrap">
            <button
              type="button"
              onClick={() => {
                if (img && !isEditing) setIsEditing(true);
                setActiveTab("templates"); setMobilePanelOpen(true);
              }}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
                activeTab === "templates"
                  ? "border-white/25 bg-[#472121] text-white"
                  : "border-white/10 bg-white/10 text-white hover:bg-white/15"
              }`}
            >
              Templates
            </button>
            <button
              type="button"
              onClick={() => {
                if (img && !isEditing) setIsEditing(true);
                setActiveTab("layers"); setMobilePanelOpen(true);
              }}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
                activeTab === "layers"
                  ? "border-white/25 bg-[#472121] text-white"
                  : "border-white/10 bg-white/10 text-white hover:bg-white/15"
              }`}
            >
              Layers
            </button>
            <button
              type="button"
              onClick={() => {
                if (img && !isEditing) setIsEditing(true);
                setActiveTab("more"); setMobilePanelOpen(true);
              }}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium ${
                activeTab === "more"
                  ? "border-white/25 bg-[#472121] text-white"
                  : "border-white/10 bg-white/10 text-white hover:bg-white/15"
              }`}
            >
              More
            </button>

            <div className="ml-1 flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-xs">
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.max(25, z - 10))}
                className="rounded px-1.5 py-0.5 hover:bg-white/15"
                aria-label="Zoom out"
              >
                −
              </button>
              <span className="min-w-[38px] text-center">{zoomPct}%</span>
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.min(200, z + 10))}
                className="rounded px-1.5 py-0.5 hover:bg-white/15"
                aria-label="Zoom in"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setZoomPct(100)}
                className="rounded px-1.5 py-0.5 font-medium hover:bg-white/15"
              >
                Fit
              </button>
            </div>
          </div>
        </div>

        {message && <p className="px-1 text-xs text-white">{message}</p>}
      <EditorAssistant onApplyEdit={runAiEdit} applying={aiEditing} />
      {beforeList.length > 0 && (
        <div
          ref={stripRef}
          className="pointer-events-none fixed bottom-24 left-4 right-20 z-40 flex gap-2 overflow-x-auto"
        >
          {beforeList.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => restoreSnap(b.snap)}
              className="pointer-events-auto relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-white bg-black shadow-lg"
              aria-label={"Restore version " + b.id}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.thumb ?? b.snap.url ?? ""} alt={"Version " + b.id} className="h-full w-full object-cover" />
              <span className="absolute left-0 top-0 rounded-br-lg bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">{b.id}</span>
            </button>
          ))}
        </div>
      )}
      </div>
  );
}
