import { html, LitElement, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type {
  HomeAssistant,
  LovelaceCardFeatureContext,
  LovelaceCardFeatureEditor,
  MarkdownCardFeatureConfig,
  TextSize,
} from "../ha/types";
import {
  DEFAULT_TARGET_FONT_SIZE,
  DEFAULT_TEXT_SIZE,
  FEATURE_EDITOR_TYPE,
  MAX_TARGET_FONT_SIZE,
  MIN_TARGET_FONT_SIZE,
} from "./const";
import { STRINGS } from "./strings";

type FieldName = "content" | "text_size" | "target_font_size";

type FormSelector =
  | { template: { preview: boolean } }
  | {
      select: { mode: string; options: { value: TextSize; label: string }[] };
    }
  | {
      number: {
        min: number;
        max: number;
        mode: string;
        unit_of_measurement: string;
      };
    };

interface FormField {
  name: FieldName;
  required?: boolean;
  selector: FormSelector;
}

const TEXT_SIZES: TextSize[] = ["normal", "scaled"];

const BASE_SCHEMA: FormField[] = [
  {
    name: "content",
    required: true,
    // The preview can't give the template this feature's variables.
    selector: { template: { preview: false } },
  },
  {
    name: "text_size",
    selector: {
      select: {
        mode: "dropdown",
        options: TEXT_SIZES.map((value) => ({
          value,
          label: STRINGS.text_size_options[value],
        })),
      },
    },
  },
];

const SCALED_SCHEMA: FormField[] = [
  ...BASE_SCHEMA,
  {
    name: "target_font_size",
    selector: {
      number: {
        min: MIN_TARGET_FONT_SIZE,
        max: MAX_TARGET_FONT_SIZE,
        mode: "slider",
        unit_of_measurement: "px",
      },
    },
  },
];

@customElement(FEATURE_EDITOR_TYPE)
export class HuiMarkdownCardFeatureEditor
  extends LitElement
  implements LovelaceCardFeatureEditor
{
  @property({ attribute: false }) public hass?: HomeAssistant;

  @property({ attribute: false }) public context?: LovelaceCardFeatureContext;

  @state() private _config?: MarkdownCardFeatureConfig;

  public setConfig(config: MarkdownCardFeatureConfig): void {
    this._config = config;
  }

  protected render() {
    if (!this.hass || !this._config) return nothing;

    const data = {
      text_size: DEFAULT_TEXT_SIZE,
      target_font_size: DEFAULT_TARGET_FONT_SIZE,
      ...this._config,
    };

    return html`
      <ha-form
        .hass=${this.hass}
        .data=${data}
        .schema=${data.text_size === "scaled" ? SCALED_SCHEMA : BASE_SCHEMA}
        .computeLabel=${this._computeLabel}
        .computeHelper=${this._computeHelper}
        @value-changed=${this._valueChanged}
      ></ha-form>
    `;
  }

  private _computeLabel = ({ name }: FormField): string => STRINGS[name];

  private _computeHelper = ({ name }: FormField): string | undefined =>
    name === "target_font_size" ? STRINGS.target_font_size_helper : undefined;

  private _valueChanged = (
    ev: CustomEvent<{ value: MarkdownCardFeatureConfig }>
  ): void => {
    ev.stopPropagation();

    const config = {
      ...ev.detail.value,
      content: ev.detail.value.content ?? "",
    };

    if (config.text_size !== "scaled") {
      delete config.text_size;
      delete config.target_font_size;
    } else if (config.target_font_size === DEFAULT_TARGET_FONT_SIZE) {
      delete config.target_font_size;
    }

    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config },
        bubbles: true,
        composed: true,
      })
    );
  };
}

declare global {
  interface HTMLElementTagNameMap {
    "hui-markdown-card-feature-editor": HuiMarkdownCardFeatureEditor;
  }
}
