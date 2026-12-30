import type { Connection } from "home-assistant-js-websocket";

/** The parts of the frontend's types this feature uses. */
export interface HomeAssistant {
  connection: Connection;
  user?: { name: string };
}

export interface LovelaceCardFeatureContext {
  entity_id?: string;
  area_id?: string;
}

export type TextSize = "normal" | "scaled";

export interface MarkdownCardFeatureConfig {
  type: string;
  content: string;
  text_size?: TextSize;
  target_font_size?: number;
}

export interface LovelaceCardFeatureEditor extends HTMLElement {
  hass?: HomeAssistant;
  context?: LovelaceCardFeatureContext;
  setConfig(config: MarkdownCardFeatureConfig): void;
}
