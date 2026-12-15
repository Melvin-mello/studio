import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const MAX_BYTES = 10 * 1024 * 1024;

function getEndpoint(): string | null {
  const raw = process.env.BG_REMOVAL_API_URL;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.pathname === "/" || url.pathname === "") {
      url.pathname = "/v1.0/removebg";
    }
    return url.toString();
  } catch {
    return null;
  }
}

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return fail("Sign in to remove backgrounds.", 401);
  }

  const apiKey = process.env.BG_REMOVAL_API_KEY;
  const endpoint = getEndpoint();
  if (!apiKey || !endpoint) {
    console.error("Background removal is not configured (BG_REMOVAL_*).");
    return fail("Background removal is not available right now.", 500);
  }

  let image: FormDataEntryValue | null = null;
  try {
    const form = await request.formData();
    image = form.get("image");
  } catch {
    return fail("Could not read the uploaded image.", 400);
  }

  if (!(image instanceof File) || image.size === 0) {
    return fail("No image was uploaded.", 400);
  }
  if (image.size > MAX_BYTES) {
    return fail("Image is too large. Maximum size is 10 MB.", 413);
  }
  if (image.type && !image.type.startsWith("image/")) {
    return fail("Only image files are supported.", 400);
  }

  const upstreamBody = new FormData();
  upstreamBody.append("image_file", image, image.name || "image.png");
  upstreamBody.append("size", "auto");
  upstreamBody.append("format", "png");

  let upstream: Response;
  try {
    upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "X-Api-Key": apiKey },
      body: upstreamBody,
    });
  } catch (error) {
    console.error("Background removal request failed:", error);
    return fail("Could not reach the background removal service.", 502);
  }

  if (!upstream.ok) {
    const details = await upstream.text().catch(() => "");
    console.error("Background removal API error:", upstream.status, details);

    if (upstream.status === 429) {
      return fail("Too many requests. Try again in a moment.", 429);
    }
    if (upstream.status === 400) {
      return fail("The service could not process this image.", 400);
    }
    return fail("Background removal is not available right now.", 502);
  }

  const bytes = await upstream.arrayBuffer();
  return new Response(bytes, {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
    },
  });
}
