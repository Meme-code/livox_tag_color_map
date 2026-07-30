import { Immutable } from "@foxglove/extension";

import { PointCloud2, PointField } from "./colorizePointCloud";

export type TagStats = {
  total_points: number;
  particle_medium_ratio: number;
  particle_poor_ratio: number;
  adhesion_medium_ratio: number;
  adhesion_poor_ratio: number;
  other_nonzero_ratio: number;
  reserved_ratio: number;
};

export const TAG_STATS_SCHEMA_NAME = "livox_tag_stats/TagStats";

export const TAG_STATS_SCHEMA_DESCRIPTION = {
  total_points: "number",
  particle_medium_ratio: "number",
  particle_poor_ratio: "number",
  adhesion_medium_ratio: "number",
  adhesion_poor_ratio: "number",
  other_nonzero_ratio: "number",
  reserved_ratio: "number",
} as const;

function asUint8Array(data: Uint8Array | number[]): Uint8Array {
  if (data instanceof Uint8Array) {
    return data;
  }
  return Uint8Array.from(data);
}

function findField(
  fields: readonly PointField[],
  name: string,
): PointField | undefined {
  return fields.find((field) => field.name === name);
}

function ratio(count: number, total: number): number {
  return total === 0 ? 0 : count / total;
}

/**
 * Aggregate Livox tag bitfield stats for one PointCloud2 frame.
 *
 * - adhesion  = bits 0–1 (spatial / glue)
 * - particle  = bits 2–3 (atmospheric)
 * - other     = bits 4–5
 * - reserved  = bits 6–7
 *
 * medium = confidence 1, poor = confidence 2
 */
export function computeTagStats(msg: Immutable<PointCloud2>): TagStats | undefined {
  const tagField = findField(msg.fields, "tag");
  if (!tagField) {
    return undefined;
  }

  const src = asUint8Array(msg.data as Uint8Array | number[]);
  const total = msg.width * msg.height;
  const step = msg.point_step;
  const view = new DataView(src.buffer, src.byteOffset, src.byteLength);

  let particleMedium = 0;
  let particlePoor = 0;
  let adhesionMedium = 0;
  let adhesionPoor = 0;
  let otherNonzero = 0;
  let reserved = 0;

  for (let i = 0; i < total; i++) {
    const tag = view.getUint8(i * step + tagField.offset);

    const adhesion = tag & 0x03;
    const particle = (tag >> 2) & 0x03;
    const other = (tag >> 4) & 0x03;
    const reservedBits = (tag >> 6) & 0x03;

    if (adhesion === 1) {
      adhesionMedium += 1;
    } else if (adhesion === 2) {
      adhesionPoor += 1;
    }

    if (particle === 1) {
      particleMedium += 1;
    } else if (particle === 2) {
      particlePoor += 1;
    }

    if (other !== 0) {
      otherNonzero += 1;
    }
    if (reservedBits !== 0) {
      reserved += 1;
    }
  }

  return {
    total_points: total,
    particle_medium_ratio: ratio(particleMedium, total),
    particle_poor_ratio: ratio(particlePoor, total),
    adhesion_medium_ratio: ratio(adhesionMedium, total),
    adhesion_poor_ratio: ratio(adhesionPoor, total),
    other_nonzero_ratio: ratio(otherNonzero, total),
    reserved_ratio: ratio(reserved, total),
  };
}
