export type PresetPrompt = { label: string; prompt: string };

const KEEP =
  " Keep the product exactly as it is: same shape, proportions, color, logo and any printed text. Do not add text, watermarks or extra objects unless asked. Return only the edited image.";

export const PRESET_PROMPTS: Record<string, PresetPrompt> = {
  upscale: {
    label: "Upscale",
    prompt:
      "Enhance this product photo: increase sharpness and fine detail, reduce noise and compression artifacts, and output it at the highest resolution you can. Do not redraw or change the product." +
      KEEP,
  },
  "ai-scenes": {
    label: "AI scenes",
    prompt:
      "Place this product in a realistic, professionally styled scene such as a marble surface, warm wood table or soft studio set. Match lighting, perspective and reflections so the product looks naturally placed." +
      KEEP,
  },
  "remove-object": {
    label: "Remove object",
    prompt:
      "Remove dust, specks, price tags, stickers, cables and any distracting small objects from this product photo. Fill the cleaned areas so the background and surface look natural and seamless." +
      KEEP,
  },
  "product-shadows": {
    label: "Product shadows",
    prompt:
      "Add a soft, realistic shadow under this product so it looks grounded on its surface. The shadow direction and softness should match the lighting in the photo." +
      KEEP,
  },
  "marketplace-ready": {
    label: "Marketplace-ready",
    prompt:
      "Make this product photo marketplace-ready: clean pure white background, product centered and evenly lit, balanced exposure and true colors, with a subtle natural shadow." +
      KEEP,
  },
  "product-staging": {
    label: "Product staging",
    prompt:
      "Stage this product in a tasteful lifestyle setting with complementary props, as in a styled catalog photo. Keep the product as the clear focus." +
      KEEP,
  },
};

export function getPresetPrompt(id: string | undefined): PresetPrompt | null {
  if (!id) return null;
  return PRESET_PROMPTS[id] ?? null;
}
