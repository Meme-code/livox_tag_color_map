import { Immutable } from "@foxglove/extension";

import { ColorMode } from "./config";
import { packBgr, tagToRgb } from "./tagColors";

/** sensor_msgs/PointField datatype for FLOAT32 */
const FLOAT32 = 7;
/** sensor_msgs/PointField datatype for UINT32 */
const UINT32 = 6;

export type PointField = {
  name: string;
  offset: number;
  datatype: number;
  count: number;
};

export type PointCloud2 = {
  header: { stamp: unknown; frame_id: string };
  height: number;
  width: number;
  fields: PointField[];
  is_bigendian: boolean;
  point_step: number;
  row_step: number;
  data: Uint8Array | number[];
  is_dense: boolean;
};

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

/**
 * Build a PointCloud2 with xyz + packed `rgb` colored from Livox `tag`.
 * Color mode for the 3D panel: BGR (packed) or BGRA (packed).
 */
export function colorizePointCloudByTag(
  msg: Immutable<PointCloud2>,
  mode: ColorMode,
): PointCloud2 | undefined {
  const tagField = findField(msg.fields, "tag");
  const xField = findField(msg.fields, "x");
  const yField = findField(msg.fields, "y");
  const zField = findField(msg.fields, "z");

  if (!tagField || !xField || !yField || !zField) {
    return undefined;
  }

  const src = asUint8Array(msg.data as Uint8Array | number[]);
  const pointCount = msg.width * msg.height;
  const srcStep = msg.point_step;

  // xyz float32 + rgb uint32
  const outStep = 16;
  const out = new Uint8Array(pointCount * outStep);
  const outView = new DataView(out.buffer, out.byteOffset, out.byteLength);
  const srcView = new DataView(src.buffer, src.byteOffset, src.byteLength);
  const littleEndian = !msg.is_bigendian;

  for (let i = 0; i < pointCount; i++) {
    const srcBase = i * srcStep;
    const outBase = i * outStep;

    const x = srcView.getFloat32(srcBase + xField.offset, littleEndian);
    const y = srcView.getFloat32(srcBase + yField.offset, littleEndian);
    const z = srcView.getFloat32(srcBase + zField.offset, littleEndian);
    const tag = srcView.getUint8(srcBase + tagField.offset);

    const rgb = packBgr(tagToRgb(tag, mode));

    outView.setFloat32(outBase + 0, x, true);
    outView.setFloat32(outBase + 4, y, true);
    outView.setFloat32(outBase + 8, z, true);
    outView.setUint32(outBase + 12, rgb, true);
  }

  return {
    header: {
      stamp: msg.header.stamp,
      frame_id: msg.header.frame_id,
    },
    height: 1,
    width: pointCount,
    fields: [
      { name: "x", offset: 0, datatype: FLOAT32, count: 1 },
      { name: "y", offset: 4, datatype: FLOAT32, count: 1 },
      { name: "z", offset: 8, datatype: FLOAT32, count: 1 },
      { name: "rgb", offset: 12, datatype: UINT32, count: 1 },
    ],
    is_bigendian: false,
    point_step: outStep,
    row_step: outStep * pointCount,
    data: out,
    is_dense: msg.is_dense,
  };
}
