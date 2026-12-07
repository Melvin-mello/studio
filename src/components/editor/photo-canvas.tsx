"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Stage, Layer, Image as KonvaImage } from "react-konva";
import type Konva from "konva";

const STAGE_WIDTH = 800;
const STAGE_HEIGHT = 600;

export default function PhotoCanvas() {
  const [url, setUrl] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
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
    setUrl(URL.createObjectURL(file));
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
    const scale = Math.min(STAGE_WIDTH / img.width, STAGE_HEIGHT / img.height);
    width = img.width * scale;
    height = img.height * scale;
    x = (STAGE_WIDTH - width) / 2;
    y = (STAGE_HEIGHT - height) / 2;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <input type="file" accept="image/*" onChange={handleFile} />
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
              />
            )}
          </Layer>
        </Stage>
      </div>
    </div>
  );
}
