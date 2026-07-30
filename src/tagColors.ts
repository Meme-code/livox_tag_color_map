import { ColorMode } from "./config";

/** RGB in 0–255. */
export type Rgb = readonly [number, number, number];

/**
 * Mid-360 / Livox tag layout (uint8):
 *   bits 0–1: spatial / glue noise between adjacent objects
 *   bits 2–3: atmospheric particles (rain, fog, dust)
 *   bits 4–5: other (e.g. dragging noise near lidar)
 *   bits 6–7: reserved
 *
 * Confidence per property: 0 = high (normal), 1 = medium, 2 = low, 3 = reserved.
 * @see https://livox-wiki-en.readthedocs.io/en/latest/tutorials/new_product/mid360/livox_eth_protocol_mid360.html#tag-information
 */
export type TagParts = {
  spatial: number;
  atmospheric: number;
  other: number;
};

export function decodeTag(tag: number): TagParts {
  return {
    spatial: tag & 0x03,
    atmospheric: (tag >> 2) & 0x03,
    other: (tag >> 4) & 0x03,
  };
}

const NORMAL: Rgb = [160, 160, 160];

const SPATIAL: readonly [Rgb, Rgb, Rgb] = [
  NORMAL,
  [255, 193, 7], // medium → amber
  [255, 87, 34], // low → deep orange
];

const ATMOSPHERIC: readonly [Rgb, Rgb, Rgb] = [
  NORMAL,
  [0, 188, 212], // medium → cyan
  [33, 150, 243], // low → blue
];

const OTHER: readonly [Rgb, Rgb, Rgb] = [
  NORMAL,
  [233, 30, 99], // medium → pink
  [156, 39, 176], // low → purple
];

const CONFIDENCE: readonly [Rgb, Rgb, Rgb] = [
  [76, 175, 80], // high → green
  [255, 193, 7], // medium → amber
  [244, 67, 54], // low → red
];

function clampConfidence(level: number): 0 | 1 | 2 {
  if (level <= 0) {
    return 0;
  }
  if (level >= 2) {
    return 2;
  }
  return 1;
}

function colorForProperty(
  level: number,
  palette: readonly [Rgb, Rgb, Rgb],
): Rgb {
  return palette[clampConfidence(level)];
}

/**
 * Pick the noisiest property (highest confidence code). Ties: other > atmospheric > spatial.
 */
function dominantProperty(parts: TagParts): {
  kind: "normal" | "spatial" | "atmospheric" | "other";
  level: number;
} {
  const { spatial, atmospheric, other } = parts;
  const max = Math.max(spatial, atmospheric, other);
  if (max === 0) {
    return { kind: "normal", level: 0 };
  }
  if (other === max) {
    return { kind: "other", level: other };
  }
  if (atmospheric === max) {
    return { kind: "atmospheric", level: atmospheric };
  }
  return { kind: "spatial", level: spatial };
}

export function tagToRgb(tag: number, mode: ColorMode): Rgb {
  const parts = decodeTag(tag);

  switch (mode) {
    case "spatial":
      return colorForProperty(parts.spatial, SPATIAL);
    case "atmospheric":
      return colorForProperty(parts.atmospheric, ATMOSPHERIC);
    case "other":
      return colorForProperty(parts.other, OTHER);
    case "confidence": {
      const worst = Math.max(parts.spatial, parts.atmospheric, parts.other);
      return CONFIDENCE[clampConfidence(worst)];
    }
    case "category":
    default: {
      const { kind, level } = dominantProperty(parts);
      switch (kind) {
        case "spatial":
          return colorForProperty(level, SPATIAL);
        case "atmospheric":
          return colorForProperty(level, ATMOSPHERIC);
        case "other":
          return colorForProperty(level, OTHER);
        case "normal":
          return NORMAL;
      }
    }
  }
}

/** Pack RGB as PointCloud2 `rgb` UINT32 in Foxglove/RViz BGR byte order. */
export function packBgr(rgb: Rgb): number {
  const [r, g, b] = rgb;
  // little-endian memory: [B, G, R, A] with A=255
  return (255 << 24) | (r << 16) | (g << 8) | b;
}

export const LEGEND_CATEGORY: { label: string; color: string }[] = [
  { label: "Normal (high confidence)", color: "rgb(160, 160, 160)" },
  { label: "Spatial noise (medium)", color: "rgb(255, 193, 7)" },
  { label: "Spatial noise (low)", color: "rgb(255, 87, 34)" },
  { label: "Atmospheric (medium)", color: "rgb(0, 188, 212)" },
  { label: "Atmospheric (low)", color: "rgb(33, 150, 243)" },
  { label: "Other / near-lidar (medium)", color: "rgb(233, 30, 99)" },
  { label: "Other / near-lidar (low)", color: "rgb(156, 39, 176)" },
];

export const LEGEND_CONFIDENCE: { label: string; color: string }[] = [
  { label: "High confidence (normal)", color: "rgb(76, 175, 80)" },
  { label: "Medium confidence", color: "rgb(255, 193, 7)" },
  { label: "Low confidence", color: "rgb(244, 67, 54)" },
];
