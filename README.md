# Livox Tag Color Map

Foxglove extension that colorizes Livox Mid-360 `PointCloud2` points from the `tag` bitfield, and publishes per-frame tag statistics.

| Topic | Purpose |
| --- | --- |
| `/livox/lidar` | Input (edit in `src/config.ts`) |
| `/livox/lidar/tag_color` | Colorized cloud — use **BGR (packed)** / **BGRA (packed)** in 3D |
| `/livox/lidar/tag_stats` | Ratios for Plot / Raw Messages |

## Quick start

```sh
npm install
npm run local-install   # install into Foxglove
# or
npm run package         # build keyang.livox-tag-color-map-0.1.0.foxe
```

Reload Foxglove, enable `/livox/lidar/tag_color` in a 3D panel, and optionally open **Livox Tag Legend**.

## Tag bitfield

From the [Livox Mid-360 protocol](https://livox-wiki-en.readthedocs.io/en/latest/tutorials/new_product/mid360/livox_eth_protocol_mid360.html#tag-information):

| Bits | Property | Meaning |
| --- | --- | --- |
| 0–1 | Spatial / adhesion | Glue / dragging noise between adjacent objects |
| 2–3 | Atmospheric / particle | Rain, fog, dust, and similar particles |
| 4–5 | Other | Other noise (often near the lidar) |
| 6–7 | Reserved | Reserved |

Per property, confidence is: **0** = high (normal) · **1** = medium · **2** = low (poor)

## Stats topic (`/tag_stats`)

Each cloud frame produces:

| Field | Meaning |
| --- | --- |
| `total_points` | Point count in the frame |
| `particle_medium_ratio` | Fraction with atmospheric confidence = 1 |
| `particle_poor_ratio` | Fraction with atmospheric confidence = 2 |
| `adhesion_medium_ratio` | Fraction with spatial/adhesion confidence = 1 |
| `adhesion_poor_ratio` | Fraction with spatial/adhesion confidence = 2 |
| `other_nonzero_ratio` | Fraction with other bits ≠ 0 |
| `reserved_ratio` | Fraction with reserved bits ≠ 0 |

Example plot path: `/livox/lidar/tag_stats.particle_poor_ratio`

## Color modes

Set Foxglove global variable `livox_tag_color_mode` to switch modes. Default is `category`.

### `category` (default)

Colors the **dominant** noise property (highest confidence code). Ties prefer Other → Atmospheric → Spatial.

| Color | Category | Confidence |
| --- | --- | --- |
| Gray `#A0A0A0` | Normal | All properties high |
| Amber `#FFC107` | Spatial | Medium |
| Deep orange `#FF5722` | Spatial | Low |
| Cyan `#00BCD4` | Atmospheric | Medium |
| Blue `#2196F3` | Atmospheric | Low |
| Pink `#E91E63` | Other | Medium |
| Purple `#9C27B0` | Other | Low |

### `confidence`

Worst confidence across all properties (ignores which noise type):

| Color | Meaning |
| --- | --- |
| Green `#4CAF50` | High confidence (normal) |
| Amber `#FFC107` | Medium confidence |
| Red `#F44336` | Low confidence |

### `spatial` / `atmospheric` / `other`

Same palettes as `category`, but only that property’s confidence is used. Points that are normal on that property stay gray.

## Configure topics

In `src/config.ts`:

```ts
export const LIVOX_CLOUD_TOPICS = ["/livox/lidar"];
```

Each input `T` produces `T/tag_color` and `T/tag_stats`. Re-run `npm run local-install` after changes.
