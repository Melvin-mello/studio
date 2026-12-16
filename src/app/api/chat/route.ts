import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
      })
    )
    .min(1)
    .max(30),
  imageBase64: z.string().max(14_000_000).optional(),
  mimeType: z.string().trim().default("image/png"),
});

const SYSTEM_PROMPT =
  "You are the AI assistant inside a product-photo editing app for online sellers. " +
  "Help users edit and improve product photos, choose backgrounds, lighting, shadows, crops and sizes, " +
  "and pick templates and styles that sell. Give short, concrete, step-by-step advice. " +
  "The app can remove backgrounds, run AI edits from a text prompt, change aspect ratios, add borders and rounded corners, " +
  "adjust brightness, contrast, saturation and sharpness, and add captions and badges. " +
  "Presets: upscale, ai-scenes, remove-object, product-shadows, marketplace-ready, product-staging. " +
  "When it helps, suggest 2 to 4 visual style ideas and give search terms the user can look up on Pinterest or Instagram. " +
  "Never invent URLs and never claim to have seen specific posts or accounts. " +
  "If the user attaches a photo, describe what you see and say what you would change. " +
  "Stay on photo editing, product presentation and selling online. " +
  "When the user asks to change the photo in the editor, end your reply with one block like <edit>short instruction</edit>. " +
  "The instruction must be one clear sentence describing the change to make to the photo. " +
  "Include at most one edit block, and only when a change is requested.";

const hits = new Map<string, number[]>();
function tooMany(userId: string) {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(userId, recent);
  return recent.length > 10;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (tooMany(user.id)) {
      return NextResponse.json(
        { error: "Too many messages. Please wait a minute." },
        { status: 429 }
      );
    }

    const parsed = chatSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }
    const { messages, imageBase64, mimeType } = parsed.data;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    let image: { data: string; mimeType: string } | null = null;
    if (imageBase64) {
      const m = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
      image = m
        ? { mimeType: m[1] || mimeType, data: m[2] }
        : { mimeType, data: imageBase64 };
    }

    const last = messages.length - 1;
    const contents = messages.map((m, i) => {
      const parts: Array<
        { text: string } | { inlineData: { data: string; mimeType: string } }
      > = [{ text: m.content }];
      if (i === last && m.role === "user" && image) {
        parts.push({ inlineData: image });
      }
      return { role: m.role === "assistant" ? "model" : "user", parts };
    });

    const model = process.env.GEMINI_CHAT_MODEL || "gemini-2.0-flash";
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents,
      config: { systemInstruction: SYSTEM_PROMPT },
    });

    const reply = response.text;
    if (!reply) {
      return NextResponse.json(
        { error: "The model returned no reply." },
        { status: 502 }
      );
    }
    return NextResponse.json({ reply, model });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Chat failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
