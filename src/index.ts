import { ExtensionContext, Immutable, MessageEvent } from "@foxglove/extension";

import { initLegendPanel } from "./LegendPanel";
import { colorizePointCloudByTag, PointCloud2 } from "./colorizePointCloud";
import {
  COLOR_MODE_VARIABLE,
  ColorMode,
  DEFAULT_COLOR_MODE,
  LIVOX_CLOUD_TOPICS,
  OUTPUT_SUFFIX,
  STATS_SUFFIX,
} from "./config";
import {
  computeTagStats,
  TAG_STATS_SCHEMA_DESCRIPTION,
  TAG_STATS_SCHEMA_NAME,
} from "./tagStats";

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

function registerTagColorConverter(
  extensionContext: ExtensionContext,
  inputTopic: string,
): void {
  extensionContext.registerMessageConverter({
    type: "topic",
    inputTopics: [inputTopic],
    outputTopic: `${inputTopic}${OUTPUT_SUFFIX}`,
    // ROS 2 schema name; Foxglove also accepts sensor_msgs/PointCloud2 for ROS 1 bags.
    outputSchemaName: "sensor_msgs/msg/PointCloud2",
    watchVariables: [COLOR_MODE_VARIABLE],
    create: (globalVariables) => {
      const mode = parseColorMode(globalVariables[COLOR_MODE_VARIABLE]);
      return (msgEvent: MessageEvent) => {
        const msg = msgEvent.message as Immutable<PointCloud2>;
        return colorizePointCloudByTag(msg, mode);
      };
    },
  });
}

function registerTagStatsConverter(
  extensionContext: ExtensionContext,
  inputTopic: string,
): void {
  extensionContext.registerMessageConverter({
    type: "topic",
    inputTopics: [inputTopic],
    outputTopic: `${inputTopic}${STATS_SUFFIX}`,
    outputSchemaName: TAG_STATS_SCHEMA_NAME,
    outputSchemaDescription: { ...TAG_STATS_SCHEMA_DESCRIPTION },
    create: () => {
      return (msgEvent: MessageEvent) => {
        const msg = msgEvent.message as Immutable<PointCloud2>;
        return computeTagStats(msg);
      };
    },
  });
}

export function activate(extensionContext: ExtensionContext): void {
  for (const topic of LIVOX_CLOUD_TOPICS) {
    registerTagColorConverter(extensionContext, topic);
    registerTagStatsConverter(extensionContext, topic);
  }

  extensionContext.registerPanel({
    name: "Livox Tag Legend",
    initPanel: initLegendPanel,
  });
}
