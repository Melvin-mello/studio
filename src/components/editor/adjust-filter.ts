export type AdjustParams = {
  brightness: number;
  exposure: number;
  contrast: number;
  highlights: number;
  shadows: number;
  temperature: number;
  saturation: number;
  hue: number;
  sharpness: number;
};

export function hasAdjustments(p: AdjustParams): boolean {
  return Object.values(p).some((v) => v !== 0);
}

const toLinear = (v: number) =>
  v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const toSrgb = (v: number) =>
  v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

function buildLut(gain: number, p: AdjustParams): Float32Array {
  const lut = new Float32Array(256);
  const exp = Math.pow(2, p.exposure / 50);
  const c = p.contrast * 2;
  const cf = (259 * (c + 255)) / (255 * (259 - c));
  for (let i = 0; i < 256; i++) {
    const lin = Math.min(1, toLinear(i / 255) * exp * gain);
    let v = toSrgb(lin) * 255 + p.brightness * 1.275;
    v = (v - 128) * cf + 128;
    lut[i] = clamp255(v);
  }
  return lut;
}

function colorMatrix(sat: number, hueDeg: number): number[] {
  const s = 1 + sat;
  const lr = 0.2126;
  const lg = 0.7152;
  const lb = 0.0722;
  const S = [
    lr * (1 - s) + s, lg * (1 - s), lb * (1 - s),
    lr * (1 - s), lg * (1 - s) + s, lb * (1 - s),
    lr * (1 - s), lg * (1 - s), lb * (1 - s) + s,
  ];
  const a = (hueDeg * Math.PI) / 180;
  const c = Math.cos(a);
  const n = Math.sin(a);
  const H = [
    0.213 + c * 0.787 - n * 0.213, 0.715 - c * 0.715 - n * 0.715, 0.072 - c * 0.072 + n * 0.928,
    0.213 - c * 0.213 + n * 0.143, 0.715 + c * 0.285 + n * 0.14, 0.072 - c * 0.072 - n * 0.283,
    0.213 - c * 0.213 - n * 0.787, 0.715 - c * 0.715 + n * 0.715, 0.072 + c * 0.928 + n * 0.072,
  ];
  const M = new Array<number>(9).fill(0);
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 3; col++) {
      for (let k = 0; k < 3; k++) {
        M[r * 3 + col] += H[r * 3 + k] * S[k * 3 + col];
      }
    }
  }
  return M;
}

export function makeAdjustFilter(p: AdjustParams) {
  const warm = (0.25 * p.temperature) / 100;
  const lutR = buildLut(1 + warm, p);
  const lutG = buildLut(1, p);
  const lutB = buildLut(1 - warm, p);
  const M = colorMatrix(p.saturation, p.hue);
  const useMatrix = p.saturation !== 0 || p.hue !== 0;
  const useTone = p.shadows !== 0 || p.highlights !== 0;

  return function adjustFilter(imageData: ImageData) {
    const d = imageData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      let r = lutR[d[i]];
      let g = lutG[d[i + 1]];
      let b = lutB[d[i + 2]];
      if (useTone) {
        const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        const delta = p.shadows * (1 - L) * (1 - L) + p.highlights * L * L;
        r = clamp255(r + delta);
        g = clamp255(g + delta);
        b = clamp255(b + delta);
      }
      if (useMatrix) {
        const nr = M[0] * r + M[1] * g + M[2] * b;
        const ng = M[3] * r + M[4] * g + M[5] * b;
        const nb = M[6] * r + M[7] * g + M[8] * b;
        r = nr;
        g = ng;
        b = nb;
      }
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }

    if (p.sharpness > 0) {
      const w = imageData.width;
      const h = imageData.height;
      const src = new Uint8ClampedArray(d);
      const amt = (p.sharpness / 100) * 1.5;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          if (src[idx + 3] === 0) continue;
          for (let ch = 0; ch < 3; ch++) {
            let sum = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                sum += src[((y + dy) * w + (x + dx)) * 4 + ch];
              }
            }
            const blur = sum / 9;
            d[idx + ch] = src[idx + ch] + amt * (src[idx + ch] - blur);
          }
        }
      }
    }
  };
}
