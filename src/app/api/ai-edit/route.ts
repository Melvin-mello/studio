import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const aiEditSchema = z.object({
  prompt: z.string().trim().min(1, "Please enter an edit prompt").max(2000),
  imageBase64: z.string().min(1, "Image data is required"),
  mimeType: z.string().trim().min(1).default("image/png"),
  aspectRatio: z.string().trim().optional(),
  provider: z.enum(["gemini", "huggingface"]).default("gemini"),
  hfModel: z.string().trim().optional(),
});

function parseImageInput(rawBase64: string, fallbackMimeType: string) {
  const dataUrlMatch = rawBase64.match(/^data:([^;]+);base64,(.+)$/);
  if (dataUrlMatch) {
    return {
      mimeType: dataUrlMatch[1] || fallbackMimeType,
      data: dataUrlMatch[2],
    };
  }
  return {
    mimeType: fallbackMimeType,
    data: rawBase64,
  };
}

async function outputToDataUrl(
  result: unknown
): Promise<{ imageUrl: string; mimeType: string } | null> {
  if (!result) return null;
  if (typeof result === "string") {
    if (result.startsWith("data:")) {
      const m = result.match(/^data:([^;]+);base64,/);
      return { imageUrl: result, mimeType: m?.[1] || "image/png" };
    }
    return { imageUrl: `data:image/png;base64,${result}`, mimeType: "image/png" };
  }
  if (typeof Blob !== "undefined" && result instanceof Blob) {
    const mimeType = result.type || "image/png";
    const buffer = Buffer.from(await result.arrayBuffer());
    return {
      imageUrl: `data:${mimeType};base64,${buffer.toString("base64")}`,
      mimeType,
    };
  }
  if (result instanceof ArrayBuffer || ArrayBuffer.isView(result)) {
    const view =
      result instanceof ArrayBuffer
        ? new Uint8Array(result)
        : new Uint8Array(result.buffer, result.byteOffset, result.byteLength);
    return {
      imageUrl: `data:image/png;base64,${Buffer.from(view).toString("base64")}`,
      mimeType: "image/png",
    };
  }
  return null;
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

    const body = await request.json();
    const parsed = aiEditSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request payload" },
        { status: 400 }
      );
    }

    const { prompt, imageBase64, mimeType, aspectRatio, provider, hfModel } =
      parsed.data;
    const imageInput = parseImageInput(imageBase64, mimeType);

    if (provider === "huggingface") {
      const hfToken =
        process.env.HF_TOKEN || process.env.HUGGINGFACEHUB_API_TOKEN;
      if (!hfToken) {
        return NextResponse.json(
          { error: "HF_TOKEN is not configured on the server." },
          { status: 500 }
        );
      }

      const { InferenceClient } = await import("@huggingface/inference");
      const hf = new InferenceClient(hfToken);
      const model =
        hfModel ||
        process.env.HF_IMAGE_EDIT_MODEL ||
        "black-forest-labs/FLUX.1-Kontext-dev";

      const imageBuffer = Buffer.from(imageInput.data, "base64");
      const inputBlob = new Blob([imageBuffer], { type: imageInput.mimeType });

      const output = await hf.imageToImage({
        model,
        inputs: inputBlob,
        parameters: {
          prompt,
        },
      });

      const formatted = await outputToDataUrl(output);
      if (!formatted) {
        return NextResponse.json(
          { error: "No edited image was returned by Hugging Face." },
          { status: 502 }
        );
      }

      return NextResponse.json({
        imageUrl: formatted.imageUrl,
        mimeType: formatted.mimeType,
        provider: "huggingface",
        model,
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    const model = process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-3";
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          inlineData: {
            data: imageInput.data,
            mimeType: imageInput.mimeType,
          },
        },
        prompt,
      ],
      config: {
        responseModalities: ["TEXT", "IMAGE"],
        ...(aspectRatio
          ? {
              imageConfig: {
                aspectRatio,
              },
            }
          : {}),
      },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData?.data) {
        const outMime = part.inlineData.mimeType || "image/png";
        const editedImageUrl = `data:${outMime};base64,${part.inlineData.data}`;
        return NextResponse.json({
          imageUrl: editedImageUrl,
          mimeType: outMime,
          provider: "gemini",
          model,
        });
      }
    }

    return NextResponse.json(
      { error: "No edited image was returned by the model." },
      { status: 502 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to edit image with AI";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
