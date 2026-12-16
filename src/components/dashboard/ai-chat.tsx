"use client";

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";

type Msg = { role: "user" | "assistant"; content: string; image?: string; edit?: string };

const STARTERS = [
  "Give me 4 style ideas for a perfume bottle photo",
  "What background sells jewelry best on Etsy?",
  "What size should my Amazon listing photo be?",
  "How do I make a phone case photo look premium?",
];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function AiChat({
  onApplyEdit,
  applying = false,
}: {
  onApplyEdit?: (prompt: string) => void;
  applying?: boolean;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [photo, setPhoto] = useState<{ dataUrl: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (f.size > MAX_IMAGE_BYTES) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhoto({ dataUrl: reader.result, name: f.name });
        setError(null);
      }
    };
    reader.readAsDataURL(f);
  }

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const attached = photo;
    const next: Msg[] = [...messages, { role: "user", content, image: attached?.dataUrl }];
    setMessages(next);
    setInput("");
    setPhoto(null);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.slice(-30).map((m) => ({
            role: m.role,
            content: m.content.slice(0, 4000),
          })),
          imageBase64: attached?.dataUrl,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setError(data.error || "Something went wrong. Please try again.");
      } else {
        const found = data.reply.match(/<edit>([\s\S]*?)<\/edit>/i);
        const edit = found ? found[1].trim() : undefined;
        const shown = data.reply.replace(/<edit>[\s\S]*?<\/edit>/gi, "").trim() || "Here is the edit I suggest.";
        setMessages([...next, { role: "assistant", content: shown, edit }]);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-1 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-950">
              Your photo editing assistant
            </h1>
            <p className="mt-2 max-w-md text-sm text-neutral-500">
              Ask for edit steps, background and template ideas, or attach a photo and get advice on it.
            </p>
            <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
              {STARTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-left text-xs text-neutral-700 hover:bg-neutral-50"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-md bg-neutral-900 px-3.5 py-2.5 text-sm text-white"
                      : "max-w-[85%] rounded-2xl rounded-bl-md border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-800"
                  }
                >
                  {m.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.image} alt="Attached" className="mb-2 max-h-48 rounded-lg" />
                  )}
                  <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  {m.edit && onApplyEdit && (
                    <button
                      type="button"
                      onClick={() => onApplyEdit(m.edit as string)}
                      disabled={applying}
                      className="mt-2 rounded-full bg-neutral-900 px-3 py-1 text-xs font-semibold text-white disabled:bg-neutral-300"
                    >
                      {applying ? "Applying..." : "Apply to photo"}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-400">
                  Thinking...
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && <p className="px-1 pb-2 text-xs font-medium text-rose-600">{error}</p>}

      <div className="shrink-0 pb-2">
        {photo && (
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs text-neutral-700">
            <span className="max-w-[200px] truncate">{photo.name}</span>
            <button type="button" onClick={() => setPhoto(null)} aria-label="Remove photo" className="text-neutral-400 hover:text-neutral-900">
              &#10005;
            </button>
          </div>
        )}
        <div className="flex items-end gap-2 rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm">
          <input ref={fileRef} type="file" accept="image/*" onChange={onPhoto} className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="Attach a photo"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
          >
            +
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
            placeholder="Ask about editing, backgrounds, templates..."
            className="max-h-32 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-sm text-neutral-900 outline-none placeholder:text-neutral-400"
          />
          <button
            type="button"
            onClick={() => send(input)}
            disabled={loading || input.trim() === ""}
            aria-label="Send"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-white disabled:bg-neutral-200 disabled:text-neutral-400"
          >
            &#8593;
          </button>
        </div>
      </div>
    </div>
  );
}
