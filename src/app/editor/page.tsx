"use client";

import dynamic from "next/dynamic";

const PhotoCanvas = dynamic(
  () => import("@/components/editor/photo-canvas"),
  { ssr: false }
);

export default function EditorPage() {
  return (
    <main className="mx-auto max-w-4xl p-8">
      <h1 className="mb-4 text-2xl font-bold">Editor test</h1>
      <PhotoCanvas />
    </main>
  );
}
