"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const PENDING_PHOTO_KEY = "instasize_pending_photo_data_url";
const PENDING_PHOTO_NAME_KEY = "instasize_pending_photo_name";

const PLATFORMS = [
  { name: "Instagram", ratio: "4:5 · 1080 × 1350 px", note: "Feed & Reels cover framing" },
  { name: "Shopify", ratio: "1:1 · 2048 × 2048 px", note: "Crisp square catalog listings" },
  { name: "YouTube", ratio: "16:9 · 1280 × 720 px", note: "High-contrast video thumbnails" },
  { name: "TikTok", ratio: "9:16 · 1080 × 1920 px", note: "Full-bleed vertical stories" },
  { name: "Pinterest", ratio: "2:3 · 1000 × 1500 px", note: "Tall editorial product pins" },
  { name: "LinkedIn", ratio: "1.91:1 · 1200 × 627 px", note: "Clean banner & post visuals" },
  { name: "X", ratio: "16:9 · 1600 × 900 px", note: "Sharp timeline media cards" },
  { name: "Facebook", ratio: "4:5 · 1080 × 1350 px", note: "Ad & page post creatives" },
];

const FEATURES = [
  {
    num: "01",
    title: "Image Resizer",
    description:
      "Adapt any visual to social, storefront, and ad dimensions in seconds. Keep focal points centered and export crisp assets without manual guesswork or quality loss.",
    cta: "Resize Your Photo",
    visual: "resizer",
  },
  {
    num: "02",
    title: "AI Image Expand",
    description:
      "Extend tight crops outward with context-aware fill. Turn vertical portraits into wide banners or add breathing room around product shots without reshooting.",
    cta: "Extend Your Image",
    visual: "expand",
  },
  {
    num: "03",
    title: "Background Remover",
    description:
      "Isolate subjects cleanly with a single click. Swap busy backdrops for pure studio white, transparent PNGs, or custom brand colors ready for product listings.",
    cta: "Remove Background",
    visual: "bg-remove",
  },
  {
    num: "04",
    title: "AI Image Upscaler",
    description:
      "Recover fine edges, textures, and clarity from low-resolution photos. Upscale thumbnails and older captures into sharp, print-ready high-definition files.",
    cta: "Upscale Image",
    visual: "upscale",
  },
  {
    num: "05",
    title: "Image Converter",
    description:
      "Switch smoothly between JPG, PNG, and WEBP formats. Prepare lightweight web graphics or lossless transparent layers tailored to your publishing workflow.",
    cta: "Convert Image",
    visual: "converter",
  },
  {
    num: "06",
    title: "Image Compressor",
    description:
      "Shrink heavy image files down to fast-loading sizes while preserving visual fidelity. Keep storefronts and portfolios snappy on every connection.",
    cta: "Compress Image",
    visual: "compressor",
  },
];

const REVIEWS = [
  {
    title: "Fastest storefront workflow",
    body: "I batch-clean product backgrounds and export matching square and story crops in minutes instead of juggling three separate tools.",
    author: "Amara K. · E-commerce Seller",
  },
  {
    title: "Clean, distraction-free editor",
    body: "Everything lives in one browser workspace—resizing, compression, and AI prompt edits feel immediate and predictable.",
    author: "David M. · Brand Designer",
  },
  {
    title: "Saved hours on campaign assets",
    body: "AI Image Expand let us adapt a single shoot across YouTube thumbnails, Instagram posts, and web banners without awkward crops.",
    author: "Priya S. · Content Creator",
  },
];

const FAQS = [
  {
    q: "What is studio?",
    a: "studio is a browser-based AI photo editor and visual workspace built for creators, sellers, and teams. Resize images, remove backgrounds, upscale clarity, and manage projects in one place.",
  },
  {
    q: "Can I get started for free?",
    a: "Yes. Create a free account to access core resizing, cropping, text overlays, and starter credits—no credit card required.",
  },
  {
    q: "How do I access my dashboard and saved projects?",
    a: "Sign up or log in from the top bar or drop a photo directly into the upload box above. Once signed in, you are taken straight to your personal dashboard.",
  },
  {
    q: "How does AI Image Expand work?",
    a: "Select a wider or taller aspect ratio and studio generates matching surrounding detail so your subject fits naturally without awkward cropping.",
  },
  {
    q: "Which image formats are supported?",
    a: "You can upload and export JPG, PNG, and WEBP files with adjustable compression and transparent background support.",
  },
  {
    q: "Do I need to install any software?",
    a: "No downloads or plugins are needed. studio runs directly in modern desktop and mobile web browsers.",
  },
  {
    q: "How do credits work on paid plans?",
    a: "Each plan includes a monthly allocation of AI editing and generation credits, plus higher batch limits and access to advanced image models.",
  },
  {
    q: "Can I cancel or switch plans anytime?",
    a: "Yes. You can upgrade, downgrade, or cancel your subscription at any time directly from your account settings.",
  },
];

const RESIZE_GUIDES = [
  "Instagram Post",
  "Instagram Story",
  "Shopify Product",
  "YouTube Thumbnail",
  "TikTok Cover",
  "Pinterest Pin",
  "LinkedIn Banner",
  "X Header",
  "Facebook Ad",
  "Etsy Listing",
  "Amazon Main Image",
  "Substack Cover",
  "Podcast Artwork",
  "WhatsApp Status",
  "Web Hero Banner",
  "Passport Photo",
  "Square Avatar",
  "Email Header",
  "App Icon",
  "Print Flyer",
  "Open Graph Card",
  "Portfolio Grid",
  "Catalog Lookbook",
  "Newsletter Banner",
];

const CREATIVE_TOOLS = [
  "Image Resizer",
  "AI Image Expand",
  "Background Remover",
  "AI Image Upscaler",
  "Image Converter",
  "Image Compressor",
  "Batch Photo Editor",
  "White Background Maker",
  "Photo Cropper",
  "Text Overlay Studio",
  "Aspect Ratio Calculator",
  "WEBP to PNG Converter",
];

export default function LandingPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [selectedPlatform, setSelectedPlatform] = useState("Instagram");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const activePlatform =
    PLATFORMS.find((p) => p.name === selectedPlatform) ?? PLATFORMS[0];

  function handleFileSelection(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadNotice("Please choose a PNG, JPG, or WEBP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadNotice("Image must be 10 MB or smaller.");
      return;
    }

    setUploadNotice(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        try {
          sessionStorage.setItem(PENDING_PHOTO_KEY, reader.result);
          sessionStorage.setItem(PENDING_PHOTO_NAME_KEY, file.name);
        } catch {
          // Ignore storage quota issues and proceed to auth
        }
      }
      router.push("/signup");
    };
    reader.readAsDataURL(file);
  }

  function handleInputChange(e: ChangeEvent<HTMLInputElement>) {
    handleFileSelection(e.target.files?.[0]);
    e.target.value = "";
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelection(e.dataTransfer.files?.[0]);
  }

  const plans = [
    {
      name: "Free",
      subtitle: "Essential tools for quick edits",
      price: "$0",
      period: "/mo",
      billingNote: "Free forever",
      cta: "Start for free",
      href: "/signup",
      featured: false,
      perks: [
        "Resize, crop, and basic filters",
        "20 starter AI credits included",
        "JPG, PNG & WEBP exports",
        "Project notes & cloud sync",
      ],
    },
    {
      name: "Pro",
      subtitle: "Built for daily creators & sellers",
      price: billingCycle === "monthly" ? "$39.99" : "$29.99",
      period: "/mo",
      billingNote:
        billingCycle === "monthly"
          ? "Billed monthly"
          : "Billed annually (save 25%)",
      cta: "Get started with Pro",
      href: "/signup",
      featured: true,
      perks: [
        "All Free features included",
        "Batch background removal (up to 100)",
        "Custom canvas dimensions",
        "AI Prompt Editing & Expand",
        "4K AI Image Upscaler",
        "Priority export queue",
      ],
    },
    {
      name: "Ultimate",
      subtitle: "High-volume catalogs & campaigns",
      price: billingCycle === "monthly" ? "$59" : "$44",
      period: "/mo",
      billingNote:
        billingCycle === "monthly"
          ? "Billed monthly"
          : "Billed annually (save 25%)",
      cta: "Choose Ultimate",
      href: "/signup",
      featured: false,
      perks: [
        "Everything in Pro",
        "Batch background removal (up to 250)",
        "5 parallel workspace sessions",
        "Full AI Editing suite",
        "4K AI Image Upscaler",
        "Unlimited saved projects",
      ],
    },
    {
      name: "Max",
      subtitle: "Maximum scale for studios & teams",
      price: billingCycle === "monthly" ? "$259" : "$199",
      period: "/mo",
      billingNote:
        billingCycle === "monthly"
          ? "Billed monthly"
          : "Billed annually (save 23%)",
      cta: "Choose Max",
      href: "/signup",
      featured: false,
      perks: [
        "Everything in Ultimate",
        "Highest monthly AI credit pool",
        "10 parallel workspace sessions",
        "Full AI Editing & Expand suite",
        "4K AI Image Upscaler",
        "Dedicated workspace support",
      ],
    },
  ];

  return (
    <div className="min-h-dvh bg-white text-neutral-900">
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="text-xl font-extrabold tracking-tight text-neutral-950"
            >
              studio
            </Link>
            <nav
              aria-label="Primary"
              className="hidden items-center gap-5 text-xs font-medium text-neutral-600 sm:flex"
            >
              <a href="#features" className="transition hover:text-neutral-950">
                Features
              </a>
              <a href="#pricing" className="transition hover:text-neutral-950">
                Pricing
              </a>
              <a href="#faq" className="transition hover:text-neutral-950">
                FAQ
              </a>
              <a href="#tools" className="transition hover:text-neutral-950">
                Tools
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50 sm:text-sm"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-neutral-800 sm:text-sm"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <p className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-[11px] font-medium text-neutral-600">
                <span className="h-1.5 w-1.5 rounded-full bg-neutral-900" />
                Built for creators, sellers &amp; visual teams
              </p>

              <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight text-neutral-950 sm:text-5xl">
                AI Photo Editor for Creators
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-600 sm:text-base">
                studio is an all-in-one photo workspace for online sellers and
                creators. Resize and crop for every platform, remove
                backgrounds, expand framing, and upscale clarity—starting free.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-sm font-medium text-white transition hover:bg-neutral-800"
                >
                  <span>Create free account</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-6 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-50"
                >
                  Log in to dashboard
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-neutral-500">
                <span className="font-medium text-neutral-700">Popular tools:</span>
                <a href="#feature-01" className="underline-offset-4 hover:text-neutral-900 hover:underline">
                  Image Resizer
                </a>
                <span>·</span>
                <a href="#feature-02" className="underline-offset-4 hover:text-neutral-900 hover:underline">
                  AI Image Expand
                </a>
                <span>·</span>
                <a href="#feature-03" className="underline-offset-4 hover:text-neutral-900 hover:underline">
                  Background Remover
                </a>
                <span>·</span>
                <a href="#feature-06" className="underline-offset-4 hover:text-neutral-900 hover:underline">
                  Image Compressor
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-12 text-center transition ${
                  isDragging
                    ? "border-neutral-900 bg-neutral-100/80"
                    : "border-neutral-200 bg-neutral-50/80 hover:border-neutral-300"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleInputChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-full bg-neutral-950 px-6 py-3 text-sm font-medium text-white shadow-xs transition hover:bg-neutral-800"
                >
                  Upload a photo
                </button>
                <p className="mt-3 text-xs font-medium text-neutral-600">
                  or drag and drop
                </p>
                <p className="mt-1 text-[11px] text-neutral-400">
                  PNG, JPG or WEBP up to 10 MB · Opens after sign up
                </p>

                {uploadNotice && (
                  <p className="mt-3 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-700">
                    {uploadNotice}
                  </p>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between px-1 text-xs text-neutral-500">
                <span>Trusted by independent creators</span>
                <div className="flex items-center gap-1.5">
                  <div className="flex -space-x-1.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-amber-200 text-[10px] font-bold text-amber-950">
                      A
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-stone-300 text-[10px] font-bold text-stone-900">
                      D
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-emerald-200 text-[10px] font-bold text-emerald-950">
                      P
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white bg-neutral-800 text-[10px] font-bold text-white">
                      +
                    </span>
                  </div>
                  <span className="font-medium text-neutral-700">4.9 ★</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-neutral-200/80 bg-neutral-50/50 py-8">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              Built for teams &amp; storefronts publishing across
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-semibold tracking-tight text-neutral-400 sm:gap-x-12 sm:text-base">
              <span>SHOPIFY</span>
              <span>ETSY</span>
              <span>AMAZON</span>
              <span>INSTAGRAM</span>
              <span>YOUTUBE</span>
              <span>PINTEREST</span>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6">
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            One-click presets
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Resize images for any platform
          </h2>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {PLATFORMS.map((platform) => {
              const active = platform.name === selectedPlatform;
              return (
                <button
                  key={platform.name}
                  type="button"
                  onClick={() => setSelectedPlatform(platform.name)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-neutral-950 text-white"
                      : "border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900"
                  }`}
                >
                  {platform.name}
                </button>
              );
            })}
          </div>

          <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-4 py-2 text-xs text-neutral-700">
            <span className="font-semibold text-neutral-950">
              {activePlatform.name}
            </span>
            <span className="text-neutral-300">•</span>
            <span className="font-mono text-[11px]">{activePlatform.ratio}</span>
            <span className="text-neutral-300">•</span>
            <span className="text-neutral-500">{activePlatform.note}</span>
          </div>

          <div className="mt-5">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-xs font-medium text-white transition hover:bg-neutral-800"
            >
              <span>Explore all image presets</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-5xl space-y-16 px-4 py-6 sm:px-6 sm:space-y-24">
          {FEATURES.map((feature, idx) => {
            const reverse = idx % 2 === 1;
            return (
              <div
                key={feature.num}
                id={`feature-${feature.num}`}
                className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10"
              >
                <div
                  className={`lg:col-span-6 ${
                    reverse ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  {feature.visual === "resizer" && (
                    <div className="grid h-64 grid-cols-12 gap-3 rounded-3xl border border-neutral-200/90 bg-neutral-100/80 p-3.5 sm:h-72">
                      <div className="col-span-7 flex flex-col justify-between rounded-2xl bg-stone-800 p-4 text-white">
                        <span className="w-fit rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-medium">
                          4:5 Portrait
                        </span>
                        <div className="mx-auto h-24 w-20 rounded-xl border border-stone-500/50 bg-emerald-800/80 shadow-inner" />
                        <span className="text-[11px] text-stone-300">
                          1080 × 1350
                        </span>
                      </div>
                      <div className="col-span-5 flex flex-col gap-3">
                        <div className="flex flex-1 flex-col justify-between rounded-2xl bg-stone-700 p-3 text-white">
                          <span className="text-[10px] text-stone-300">
                            16:9 Banner
                          </span>
                          <div className="mx-auto h-8 w-16 rounded-lg bg-emerald-800/80" />
                        </div>
                        <div className="flex flex-1 flex-col justify-between rounded-2xl bg-stone-900 p-3 text-white">
                          <span className="text-[10px] text-stone-300">
                            1:1 Square
                          </span>
                          <div className="mx-auto h-10 w-10 rounded-lg bg-emerald-800/80" />
                        </div>
                      </div>
                    </div>
                  )}

                  {feature.visual === "expand" && (
                    <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-3xl border border-neutral-200/90 bg-gradient-to-br from-stone-200 via-neutral-100 to-amber-100/60 p-6 sm:h-72">
                      <div className="flex h-full w-full items-center justify-center rounded-2xl border border-dashed border-neutral-400/70 bg-white/40 p-4">
                        <div className="flex h-36 w-44 flex-col items-center justify-center rounded-2xl border border-neutral-300 bg-white shadow-sm">
                          <div className="h-12 w-24 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500" />
                          <span className="mt-2.5 text-[11px] font-medium text-neutral-700">
                            Original Crop + AI Fill
                          </span>
                        </div>
                      </div>
                      <span className="absolute bottom-4 right-4 rounded-full bg-neutral-950 px-3 py-1 text-[11px] font-medium text-white">
                        Expanded 16:9
                      </span>
                    </div>
                  )}

                  {feature.visual === "bg-remove" && (
                    <div
                      className="relative flex h-64 items-center justify-center rounded-3xl border border-neutral-200/90 p-6 sm:h-72"
                      style={{
                        backgroundImage:
                          "linear-gradient(45deg, #f5f5f5 25%, transparent 25%), linear-gradient(-45deg, #f5f5f5 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f5f5f5 75%), linear-gradient(-45deg, transparent 75%, #f5f5f5 75%)",
                        backgroundSize: "20px 20px",
                        backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                      }}
                    >
                      <div className="flex flex-col items-center">
                        <div className="h-5 w-8 rounded-t-md bg-neutral-900" />
                        <div className="flex h-28 w-20 items-center justify-center rounded-2xl border border-neutral-300 bg-white shadow-md">
                          <span className="text-[11px] font-semibold tracking-wider text-neutral-800">
                            STUDIO
                          </span>
                        </div>
                      </div>
                      <span className="absolute bottom-4 left-4 rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] font-medium text-neutral-800 shadow-xs">
                        Transparent PNG
                      </span>
                    </div>
                  )}

                  {feature.visual === "upscale" && (
                    <div className="grid h-64 grid-cols-2 overflow-hidden rounded-3xl border border-neutral-200/90 sm:h-72">
                      <div className="flex flex-col justify-between bg-teal-950/90 p-5 text-white">
                        <span className="w-fit rounded-full bg-white/15 px-2.5 py-0.5 text-[10px]">
                          1× Low-Res
                        </span>
                        <div className="mx-auto h-20 w-20 rounded-2xl bg-teal-600/40 blur-[2px]" />
                        <span className="text-[11px] text-teal-200/80">
                          Soft edges
                        </span>
                      </div>
                      <div className="flex flex-col justify-between bg-gradient-to-br from-teal-700 to-emerald-800 p-5 text-white">
                        <span className="w-fit rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-neutral-950">
                          4× Crisp HD
                        </span>
                        <div className="mx-auto h-20 w-20 rounded-2xl border-2 border-amber-300/80 bg-teal-500 shadow-md" />
                        <span className="text-[11px] text-emerald-100">
                          Restored detail
                        </span>
                      </div>
                    </div>
                  )}

                  {feature.visual === "converter" && (
                    <div className="grid h-64 grid-cols-12 gap-3 rounded-3xl border border-neutral-200/90 bg-neutral-100/80 p-3.5 sm:h-72">
                      <div className="col-span-7 flex flex-col justify-between rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 p-4 text-white">
                        <span className="text-xs font-medium text-white/90">
                          Source File
                        </span>
                        <span className="w-fit rounded-lg bg-black/25 px-2.5 py-1 font-mono text-xs font-bold">
                          JPG
                        </span>
                      </div>
                      <div className="col-span-5 flex flex-col gap-3">
                        <div className="flex flex-1 flex-col justify-between rounded-2xl bg-sky-600 p-3.5 text-white">
                          <span className="text-[11px] text-sky-100">
                            Web Optimized
                          </span>
                          <span className="w-fit rounded-md bg-black/25 px-2 py-0.5 font-mono text-xs font-bold">
                            WEBP
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col justify-between rounded-2xl bg-neutral-900 p-3.5 text-white">
                          <span className="text-[11px] text-neutral-300">
                            Lossless Alpha
                          </span>
                          <span className="w-fit rounded-md bg-white/15 px-2 py-0.5 font-mono text-xs font-bold">
                            PNG
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {feature.visual === "compressor" && (
                    <div className="grid h-64 grid-cols-2 gap-3 rounded-3xl border border-neutral-200/90 bg-neutral-100/80 p-3.5 sm:h-72">
                      <div className="flex flex-col justify-between rounded-2xl bg-amber-200/80 p-4">
                        <span className="text-xs font-medium text-amber-950">
                          Original
                        </span>
                        <span className="w-fit rounded-full bg-white/90 px-3 py-1 font-mono text-xs font-semibold text-neutral-900">
                          8.4 MB
                        </span>
                      </div>
                      <div className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-xs">
                        <span className="text-xs font-medium text-emerald-700">
                          Optimized (-88%)
                        </span>
                        <span className="w-fit rounded-full bg-neutral-950 px-3 py-1 font-mono text-xs font-semibold text-white">
                          1.0 MB
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div
                  className={`lg:col-span-6 ${
                    reverse ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <span className="font-mono text-xs font-semibold text-neutral-400">
                    {feature.num}
                  </span>
                  <h3 className="mt-1.5 text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
                    {feature.description}
                  </p>
                  <div className="mt-6">
                    <Link
                      href="/signup"
                      className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-xs font-medium text-white transition hover:bg-neutral-800 sm:text-sm"
                    >
                      <span>{feature.cta}</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        <section id="pricing" className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
              studio pricing: free editing and paid AI plans
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
              Resize, crop, add text, and save core edits for free. Paid plans
              unlock higher AI usage allowances, batch background removal, and
              4K upscaling.
            </p>

            <div className="mt-5 inline-flex rounded-full border border-neutral-200 bg-neutral-50 p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`rounded-full px-4 py-1.5 transition ${
                  billingCycle === "monthly"
                    ? "bg-neutral-950 text-white"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("yearly")}
                className={`rounded-full px-4 py-1.5 transition ${
                  billingCycle === "yearly"
                    ? "bg-neutral-950 text-white"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Yearly
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className="flex flex-col justify-between rounded-3xl border border-neutral-200/90 bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)]"
              >
                <div>
                  <div
                    className={`rounded-2xl p-4 ${
                      plan.featured
                        ? "bg-neutral-950 text-white"
                        : "bg-neutral-50 text-neutral-950"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-bold">{plan.name}</span>
                      {plan.featured && (
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-neutral-950">
                          Popular
                        </span>
                      )}
                    </div>
                    <p
                      className={`mt-1 text-xs ${
                        plan.featured ? "text-neutral-300" : "text-neutral-500"
                      }`}
                    >
                      {plan.subtitle}
                    </p>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-2xl font-bold tracking-tight">
                        {plan.price}
                      </span>
                      <span
                        className={`text-xs ${
                          plan.featured ? "text-neutral-400" : "text-neutral-500"
                        }`}
                      >
                        {plan.period}
                      </span>
                    </div>
                    <p
                      className={`mt-1 text-[11px] ${
                        plan.featured ? "text-neutral-400" : "text-neutral-500"
                      }`}
                    >
                      {plan.billingNote}
                    </p>
                  </div>

                  <Link
                    href={plan.href}
                    className={`mt-3 block w-full rounded-full px-4 py-2.5 text-center text-xs font-medium transition ${
                      plan.featured
                        ? "bg-neutral-950 text-white hover:bg-neutral-800"
                        : "border border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-50"
                    }`}
                  >
                    {plan.cta}
                  </Link>

                  <ul className="mt-4 space-y-2.5 border-t border-neutral-100 pt-4 text-xs text-neutral-600">
                    {plan.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2">
                        <span className="mt-0.5 text-neutral-900">✓</span>
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-neutral-200/80 bg-neutral-50/50 py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                Testimonials
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
                Loved by studio Creators
              </h2>
              <p className="mt-1.5 text-xs text-neutral-500">
                4.9 ★★★★★ · Rated by independent sellers and visual teams
              </p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {REVIEWS.map((review) => (
                <div
                  key={review.title}
                  className="flex flex-col justify-between rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-[0_1px_4px_rgba(0,0,0,0.02)]"
                >
                  <div>
                    <div className="text-xs tracking-wider text-neutral-900">
                      ★★★★★
                    </div>
                    <h3 className="mt-2 text-sm font-semibold text-neutral-950">
                      {review.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-neutral-600">
                      {review.body}
                    </p>
                  </div>
                  <p className="mt-4 border-t border-neutral-100 pt-3 text-[11px] font-medium text-neutral-500">
                    {review.author}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <div className="text-center">
            <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              FAQ
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-1.5 text-xs text-neutral-500">
              Have more questions? Create an account to explore the workspace
              directly.
            </p>
          </div>

          <div className="mt-8 divide-y divide-neutral-200 rounded-3xl border border-neutral-200/90 bg-white px-5 sm:px-6">
            {FAQS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-sm font-medium text-neutral-900"
                  >
                    <span>{item.q}</span>
                    <span className="shrink-0 text-neutral-400">
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-xs leading-relaxed text-neutral-600 sm:text-sm">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section id="tools" className="border-t border-neutral-200/80 bg-neutral-50/40 py-16">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            <h2 className="text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl">
              Free Resize Guides
            </h2>
            <p className="mx-auto mt-1.5 max-w-xl text-xs text-neutral-500">
              Preparing visuals for a specific channel? Pick a preset below and
              launch your studio session.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {RESIZE_GUIDES.map((guide) => (
                <Link
                  key={guide}
                  href="/signup"
                  className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-[11px] text-neutral-600 transition hover:border-neutral-300 hover:text-neutral-950"
                >
                  {guide}
                </Link>
              ))}
            </div>

            <div className="mt-14">
              <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
                All-in-one suite
              </p>
              <h3 className="mt-1 text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl">
                Explore Free Creative Tools
              </h3>
              <p className="mx-auto mt-1.5 max-w-lg text-xs text-neutral-500">
                Everything you need to polish product shots, social graphics,
                and web assets inside one clean workspace.
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {CREATIVE_TOOLS.map((tool) => (
                  <Link
                    key={tool}
                    href="/signup"
                    className="rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs text-neutral-700 transition hover:border-neutral-300 hover:text-neutral-950"
                  >
                    {tool}
                  </Link>
                ))}
              </div>

              <div className="mt-6">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 text-xs font-medium text-white transition hover:bg-neutral-800"
                >
                  Explore All Tools
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-neutral-200/80 bg-white py-10">
          <div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
            <h2 className="text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl">
              The AI photo editor for creators
            </h2>
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50 sm:text-sm"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-neutral-950 px-5 py-2 text-xs font-medium text-white transition hover:bg-neutral-800 sm:text-sm"
              >
                Start editing
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200/80 bg-neutral-50/50 py-12 text-xs text-neutral-500">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <Link
                href="/"
                className="text-lg font-extrabold tracking-tight text-neutral-950"
              >
                studio
              </Link>
              <p className="mt-2 max-w-xs leading-relaxed text-neutral-500">
                Modern browser photo editing, resizing, and AI background tools
                for creators and online businesses.
              </p>
              <div className="mt-4 flex items-center gap-2">
                <Link
                  href="/signup"
                  className="rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-neutral-800"
                >
                  Create account
                </Link>
                <Link
                  href="/login"
                  className="rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50"
                >
                  Log in
                </Link>
              </div>
            </div>

            <div>
              <p className="font-semibold uppercase tracking-wider text-neutral-900">
                Free Tools
              </p>
              <ul className="mt-3 space-y-2">
                <li><a href="#feature-01" className="hover:text-neutral-900">Image Resizer</a></li>
                <li><a href="#feature-02" className="hover:text-neutral-900">AI Image Expand</a></li>
                <li><a href="#feature-03" className="hover:text-neutral-900">Background Remover</a></li>
                <li><a href="#feature-04" className="hover:text-neutral-900">AI Image Upscaler</a></li>
                <li><a href="#feature-05" className="hover:text-neutral-900">Image Converter</a></li>
                <li><a href="#feature-06" className="hover:text-neutral-900">Image Compressor</a></li>
              </ul>
            </div>

            <div>
              <p className="font-semibold uppercase tracking-wider text-neutral-900">
                Platforms
              </p>
              <ul className="mt-3 space-y-2">
                <li><a href="#tools" className="hover:text-neutral-900">Instagram</a></li>
                <li><a href="#tools" className="hover:text-neutral-900">Shopify</a></li>
                <li><a href="#tools" className="hover:text-neutral-900">YouTube</a></li>
                <li><a href="#tools" className="hover:text-neutral-900">TikTok</a></li>
                <li><a href="#tools" className="hover:text-neutral-900">Pinterest</a></li>
                <li><a href="#tools" className="hover:text-neutral-900">LinkedIn</a></li>
              </ul>
            </div>

            <div>
              <p className="font-semibold uppercase tracking-wider text-neutral-900">
                Account
              </p>
              <ul className="mt-3 space-y-2">
                <li><Link href="/login" className="hover:text-neutral-900">Log in</Link></li>
                <li><Link href="/signup" className="hover:text-neutral-900">Sign up</Link></li>
                <li><a href="#pricing" className="hover:text-neutral-900">Pricing</a></li>
                <li><a href="#faq" className="hover:text-neutral-900">FAQ</a></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200/80 pt-6 text-[11px] text-neutral-400">
            <span>© {new Date().getFullYear()} studio. All rights reserved.</span>
            <span>Web Workspace</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
