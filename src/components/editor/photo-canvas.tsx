"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Stage, Layer, Image as KonvaImage } from "react-konva";
import Konva from "konva";
import {
  uploadProjectPhoto,
  saveEditorSettings,
} from "@/lib/storage/project-photos";

const STAGE_WIDTH = 800;
const STAGE_HEIGHT = 600;

type PhotoCanvasProps = {
  userId?: string;
  projectId?: string;
};

export default function PhotoCanvas({ userId, projectId }: PhotoCanvasProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [rotation, setRotation] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const imageRef = useRef<Konva.Image>(null);

  useEffect(() => {
    if (!url) {
      return;
    }
    const image = new window.Image();
    image.onload = () => setImg(image);
    image.src = url;
    return () => {
      URL.revokeObjectURL(url);
      setImg(null);
    };
  }, [url]);

  useEffect(() => {
    const node = imageRef.current;
    if (!node || !img) {
      return;
    }
    node.cache();
    node.getLayer()?.batchDraw();
  }, [img, rotation, flipped, brightness, contrast]);

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0];
    if (!picked || !picked.type.startsWith("image/")) {
      return;
    }
    setRotation(0);
    setFlipped(false);
    setBrightness(0);
    setContrast(0);
    setMessage(null);
    setFile(picked);
    setUrl(URL.createObjectURL(picked));
  }

  function rotateLeft() {
    setRotation((r) => (r + 270) % 360);
  }

  function rotateRight() {
    setRotation((r) => (r + 90) % 360);
  }

  function flipHorizontal() {
    setFlipped((f) => !f);
  }

  function downloadPng() {
    const stage = stageRef.current;
    if (!stage) {
      return;
    }
    const dataUrl = stage.toDataURL({ pixelRatio: 2 });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = "photoflow-edit.png";
    link.click();
  }

  async function saveToProject() {
    const stage = stageRef.current;
    if (!stage || !file || !userId || !projectId) {
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const blob = await stage.toBlob({ pixelRatio: 1, mimeType: "image/png" });
      const edited = new File([blob], "edit.png", { type: "image/png" });
      const photoPath = await uploadProjectPhoto(userId, projectId, edited);
      await saveEditorSettings(
        projectId,
        { rotation, flipped, brightness, contrast },
        photoPath
      );
      setMessage("Saved to project.");
    } catch (error) {
      console.error(error);
      setMessage("Save failed. Check the terminal for details.");
    } finally {
      setSaving(false);
    }
  }

  let width = 0;
  let height = 0;
  let x = 0;
  let y = 0;

  if (img) {
    const swapped = rotation === 90 || rotation === 270;
    const imgW = swapped ? img.height : img.width;
    const imgH = swapped ? img.width : img.height;
    const scale = Math.min(STAGE_WIDTH / imgW, STAGE_HEIGHT / imgH);
    width = img.width * scale;
    height = img.height * scale;
    x = STAGE_WIDTH / 2;
    y = STAGE_HEIGHT / 2;
  }

  const filters = [Konva.Filters.Brightness, Konva.Filters.Contrast];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <input type="file" accept="image/*" onChange={handleFile} />
        <button
          type="button"
          onClick={rotateLeft}
          disabled={!img}
          className="rounded border px-4 py-2 disabled:opacity-40"
        >
          Rotate left
        </button>
        <button
          type="button"
          onClick={rotateRight}
          disabled={!img}
          className="rounded border px-4 py-2 disabled:opacity-40"
        >
          Rotate right
        </button>
        <button
          type="button"
          onClick={flipHorizontal}
          disabled={!img}
          className="rounded border px-4 py-2 disabled:opacity-40"
        >
          Flip
        </button>
        <button
          type="button"
          onClick={downloadPng}
          disabled={!img}
          className="rounded bg-black px-4 py-2 text-white disabled:opacity-40"
        >
          Download PNG
        </button>
        {userId && projectId && (
          <button
            type="button"
            onClick={saveToProject}
            disabled={!img || saving}
            className="rounded border px-4 py-2 disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save to project"}
          </button>
        )}
      </div>

      {message && <p className="text-sm">{message}</p>}

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2">
          Brightness
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={brightness}
            disabled={!img}
            onChange={(e) => setBrightness(Number(e.target.value))}
          />
        </label>
        <label className="flex items-center gap-2">
          Contrast
          <input
            type="range"
            min={-100}
            max={100}
            step={1}
            value={contrast}
            disabled={!img}
            onChange={(e) => setContrast(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="inline-block border bg-gray-100">
        <Stage ref={stageRef} width={STAGE_WIDTH} height={STAGE_HEIGHT}>
          <Layer>
            {img && (
              <KonvaImage
                ref={imageRef}
                image={img}
                x={x}
                y={y}
                width={width}
                height={height}
                offsetX={width / 2}
                offsetY={height / 2}
                rotation={rotation}
                scaleX={flipped ? -1 : 1}
                filters={filters}
                brightness={brightness}
                contrast={contrast}
              />
            )}
          </Layer>
        </Stage>
      </div>
    </div>
  );
}
