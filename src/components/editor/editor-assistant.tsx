"use client";

import { useState } from "react";
import AiChat from "@/components/dashboard/ai-chat";

export default function EditorAssistant({
  onApplyEdit,
  applying,
}: {
  onApplyEdit: (prompt: string) => void;
  applying: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI assistant"
          className="fixed bottom-24 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-neutral-900 text-white shadow-lg ring-1 ring-white/20 hover:bg-neutral-800"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      )}
      <aside
        aria-hidden={!open}
        className={`fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-neutral-200 bg-neutral-50 shadow-2xl transition-transform duration-200 sm:w-[420px] ${
          open ? "translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-neutral-200 bg-white px-4 py-3">
          <p className="text-sm font-semibold text-neutral-900">AI assistant</p>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close AI assistant"
            className="text-neutral-400 hover:text-neutral-900"
          >
            &#10005;
          </button>
        </div>
        <div className="min-h-0 flex-1 px-3">
          <AiChat
            applying={applying}
            onApplyEdit={(prompt) => {
              onApplyEdit(prompt);
              setOpen(false);
            }}
          />
        </div>
      </aside>
    </>
  );
}
