import { PanelExtensionContext } from "@foxglove/extension";
import { ReactElement, useEffect, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import {
  COLOR_MODE_VARIABLE,
  ColorMode,
  DEFAULT_COLOR_MODE,
  LIVOX_CLOUD_TOPICS,
  OUTPUT_SUFFIX,
  STATS_SUFFIX,
} from "./config";
import { LEGEND_CATEGORY, LEGEND_CONFIDENCE } from "./tagColors";

function parseColorMode(value: unknown): ColorMode {
  if (
    value === "category" ||
    value === "confidence" ||
    value === "spatial" ||
    value === "atmospheric" ||
    value === "other"
  ) {
    return value;
  }
  return DEFAULT_COLOR_MODE;
}

function Swatch({ color, label }: { color: string; label: string }): ReactElement {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
      <span
        style={{
          width: 14,
          height: 14,
          borderRadius: 2,
          background: color,
          border: "1px solid rgba(255,255,255,0.25)",
          flexShrink: 0,
        }}
      />
      <span style={{ fontSize: 13 }}>{label}</span>
    </div>
  );
}

function LegendPanel({ context }: { context: PanelExtensionContext }): ReactElement {
  const [colorMode, setColorMode] = useState<ColorMode>(DEFAULT_COLOR_MODE);
  const [renderDone, setRenderDone] = useState<(() => void) | undefined>();

  useLayoutEffect(() => {
    context.onRender = (renderState, done) => {
      setRenderDone(() => done);
      const variables = renderState.variables;
      if (variables) {
        setColorMode(parseColorMode(variables.get(COLOR_MODE_VARIABLE)));
      }
    };

    context.watch("variables");
  }, [context]);

  useEffect(() => {
    renderDone?.();
  }, [renderDone]);

  const legend = colorMode === "confidence" ? LEGEND_CONFIDENCE : LEGEND_CATEGORY;

  return (
    <div style={{ padding: 12, fontFamily: "sans-serif", lineHeight: 1.4, overflow: "auto" }}>
      <div style={{ fontWeight: 600, marginBottom: 8 }}>Livox tag color map</div>
      <p style={{ margin: "0 0 12px", opacity: 0.8, fontSize: 12 }}>
        Mid-360 <code>tag</code> is an 8-bit bitfield. This extension publishes a colorized{" "}
        <code>PointCloud2</code> with packed <code>rgb</code>. In the 3D panel, set color mode to{" "}
        <b>BGR (packed)</b> or <b>BGRA (packed)</b>.
      </p>

      <div style={{ fontSize: 12, marginBottom: 12, opacity: 0.9 }}>
        <div>
          Color mode: <code>{colorMode}</code>
        </div>
        <div style={{ marginTop: 4 }}>
          Change via global variable <code>{COLOR_MODE_VARIABLE}</code> (
          <code>category</code> | <code>confidence</code> | <code>spatial</code> |{" "}
          <code>atmospheric</code> | <code>other</code>).
        </div>
      </div>

      <div style={{ fontWeight: 600, marginBottom: 6, fontSize: 13 }}>Legend</div>
      {legend.map((item) => (
        <Swatch key={item.label} color={item.color} label={item.label} />
      ))}

      <div style={{ fontWeight: 600, margin: "14px 0 6px", fontSize: 13 }}>Topics</div>
      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12 }}>
        {LIVOX_CLOUD_TOPICS.map((topic) => (
          <li key={topic} style={{ marginBottom: 4 }}>
            <div>
              <code>{topic}</code> → <code>{`${topic}${OUTPUT_SUFFIX}`}</code> (color)
            </div>
            <div>
              <code>{topic}</code> → <code>{`${topic}${STATS_SUFFIX}`}</code> (stats)
            </div>
          </li>
        ))}
      </ul>
      <p style={{ margin: "10px 0 0", opacity: 0.75, fontSize: 11 }}>
        Plot e.g. <code>{`${LIVOX_CLOUD_TOPICS[0] ?? "/livox/lidar"}${STATS_SUFFIX}.particle_poor_ratio`}</code>.
        Edit <code>src/config.ts</code> if your Livox topic name differs, then re-run{" "}
        <code>npm run local-install</code>.
      </p>
    </div>
  );
}

export function initLegendPanel(context: PanelExtensionContext): () => void {
  const root = createRoot(context.panelElement);
  root.render(<LegendPanel context={context} />);
  return () => {
    root.unmount();
  };
}
