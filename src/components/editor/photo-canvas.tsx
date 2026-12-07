"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Stage, Layer, Image as KonvaImage } from "react-konva";
import type Konva from "konva";

const STAGE_WIDTH = 800;
const STAGE_HEIGHT = 600;

export default function PhotoCanvas() {
  const [url, setUrl] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const stageRef = useRef<Konva.Stage>(null);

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

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) {
      return;
    }
    setRotation(0);
    setFlipped(false);
    setUrl(URL.createObjectURL(file));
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
      </div>
      <div className="inline-block border bg-gray-100">
        <Stage ref={stageRef} width={STAGE_WIDTH} height={STAGE_HEIGHT}>
          <Layer>
            {img && (
              <KonvaImage
                image={img}
                x={x}
                y={y}
                width={width}
                height={height}
                offsetX={width / 2}
                offsetY={height / 2}
                rotation={rotation}
                scaleX={flipped ? -1 : 1}
              />
            )}
          </Layer>
        </Stage>
      </div>
    </div>
  );
}
