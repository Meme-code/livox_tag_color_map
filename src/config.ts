/**
 * Edit these topics to match your Livox ROS driver publish names.
 * Each entry creates an in-app topic converter: input -> `${input}${outputSuffix}`.
 */
export const LIVOX_CLOUD_TOPICS = ["/livox/lidar"];

/** Suffix appended to each input topic for the colorized cloud. */
export const OUTPUT_SUFFIX = "/tag_color";

/** Suffix appended to each input topic for per-frame tag statistics. */
export const STATS_SUFFIX = "/tag_stats";

/**
 * Default color mode when the Foxglove global variable `livox_tag_color_mode` is unset.
 *
 * - category: color by dominant noise property (spatial / atmospheric / other)
 * - confidence: color by worst confidence across all properties
 * - spatial | atmospheric | other: color by that property's confidence only
 */
export type ColorMode = "category" | "confidence" | "spatial" | "atmospheric" | "other";

export const DEFAULT_COLOR_MODE: ColorMode = "category";

export const COLOR_MODE_VARIABLE = "livox_tag_color_mode";
