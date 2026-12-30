import type { PropertyValues } from "lit";
import { css, html, LitElement, nothing } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import "../ha/components/ha-text-contain";
import type { HaTextContain } from "../ha/components/ha-text-contain";
import type {
  HomeAssistant,
  LovelaceCardFeatureContext,
  LovelaceCardFeatureEditor,
  MarkdownCardFeatureConfig,
} from "../ha/types";
import { registerCustomCardFeature } from "../utils/custom-cards";
import { FeatureHider } from "../utils/feature-hider";
import { loadMarkdown } from "../utils/load-markdown";
import { followInAppLink } from "../utils/navigate";
import { TemplateSubscription } from "../utils/template-subscription";
import {
  DEFAULT_TARGET_FONT_SIZE,
  FEATURE_EDITOR_TYPE,
  FEATURE_NAME,
  FEATURE_TYPE,
  MAX_TARGET_FONT_SIZE,
  MIN_TARGET_FONT_SIZE,
} from "./const";
import { STRINGS } from "./strings";

registerCustomCardFeature({
  type: FEATURE_TYPE,
  name: FEATURE_NAME,
  configurable: true,
});

/** Links are inside `ha-markdown`, out of reach of this element's styles. */
const linkStyles = new CSSStyleSheet();

linkStyles.replaceSync("a[href] { pointer-events: auto; }");

@customElement(FEATURE_TYPE)
export class HuiMarkdownCardFeature extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;

  @property({ attribute: false }) public context?: LovelaceCardFeatureContext;

  @state() private _config?: MarkdownCardFeatureConfig;

  @state() private _text = "";

  @state() private _error?: string;

  @state() private _markdownLoaded = false;

  /** `ha-markdown` has drawn something, which it does a moment after it's set. */
  @state() private _drawn = false;

  @query("ha-markdown") private _markdown?: LitElement;

  @query("hui-markdown-text-contain") private _textContain?: HaTextContain;

  /** The content `_text` came from. */
  private _renderedContent?: string;

  private _hider = new FeatureHider(this);

  private _subscription = new TemplateSubscription(
    (text) => {
      this._text = text;
      this._error = undefined;
      this._renderedContent = this._config?.content;
    },
    (message) => {
      // Like the Markdown card, keep the last text when a template that has
      // worked fails, such as while Home Assistant starts.
      if (this._renderedContent === this._config?.content) return;

      this._error = message;
    }
  );

  static getStubConfig(): MarkdownCardFeatureConfig {
    return {
      type: `custom:${FEATURE_TYPE}`,
      content: "The **Markdown** feature shows text on a tile.",
    };
  }

  public static async getConfigElement(): Promise<LovelaceCardFeatureEditor> {
    await import("./hui-markdown-card-feature-editor");

    return document.createElement(FEATURE_EDITOR_TYPE);
  }

  public setConfig(config: MarkdownCardFeatureConfig): void {
    // Empty content is allowed, so clearing the editor isn't an error.
    if ((config?.content ?? undefined) === undefined) {
      throw new Error("Content required");
    }

    this._config = config;
  }

  public connectedCallback(): void {
    super.connectedCallback();
    // Before the first paint, so an empty row never shows.
    this._hider.update(!this._visible);
    this._subscribe();
    void this._loadMarkdown();
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    this._subscription.stop();
    this._hider.release();
  }

  private get _visible(): boolean {
    return this._error !== undefined || (this._hasMarkdown && this._drawn);
  }

  private get _hasMarkdown(): boolean {
    return (
      this._error === undefined &&
      this._markdownLoaded &&
      this._text.trim() !== ""
    );
  }

  private async _loadMarkdown(): Promise<void> {
    await loadMarkdown();
    this._markdownLoaded = true;
  }

  /** Text can draw nothing, such as an HTML comment. */
  private async _checkDrawn(): Promise<void> {
    const markdown = this._markdown;

    await markdown?.updateComplete;

    if (!markdown || markdown !== this._markdown) return;

    const content = markdown.shadowRoot?.querySelector("ha-markdown-element");

    // If the frontend changes that element, show the text rather than lose it.
    this._drawn =
      !content ||
      content.childElementCount > 0 ||
      content.textContent.trim() !== "";
  }

  private _subscribe(): void {
    if (!this.isConnected || !this._config || !this.hass) return;

    this._subscription.start({
      connection: this.hass.connection,
      template: this._config.content,
      variables: {
        config: this._config,
        user: this.hass.user?.name,
        entity: this.context?.entity_id,
      },
    });
  }

  protected render() {
    if (!this._config) return nothing;

    if (this._error !== undefined) {
      return html`<div class="error">
        ${STRINGS.template_error}: ${this._error}
      </div>`;
    }

    if (!this._hasMarkdown) return nothing;

    const markdown = html`<ha-markdown
      cache
      breaks
      .content=${this._text}
    ></ha-markdown>`;

    if (this._config.text_size !== "scaled") return markdown;

    return html`
      <hui-markdown-text-contain
        .minSize=${MIN_TARGET_FONT_SIZE}
        .maxSize=${this._targetFontSize}
        @content-resize=${this._fitText}
      >
        ${markdown}
      </hui-markdown-text-contain>
    `;
  }

  protected willUpdate(changedProps: PropertyValues): void {
    super.willUpdate(changedProps);

    if (!this._hasMarkdown) this._drawn = false;
  }

  protected updated(changedProps: PropertyValues): void {
    super.updated(changedProps);

    if (
      changedProps.has("hass") ||
      changedProps.has("context") ||
      changedProps.has("_config")
    ) {
      this._subscribe();
    }

    if (this.isConnected) this._hider.update(!this._visible);

    void this._checkDrawn();

    const root = this._markdown?.shadowRoot;

    if (root && !root.adoptedStyleSheets.includes(linkStyles)) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, linkStyles];
    }
  }

  private get _targetFontSize(): number {
    const size = Number(this._config?.target_font_size);

    return Math.max(
      MIN_TARGET_FONT_SIZE,
      Math.min(MAX_TARGET_FONT_SIZE, size || DEFAULT_TARGET_FONT_SIZE)
    );
  }

  private _fitText = () => {
    this._textContain?.fit();
  };

  protected firstUpdated(changedProps: PropertyValues): void {
    super.firstUpdated(changedProps);
    this.addEventListener("click", followInAppLink);
  }

  static styles = css`
    :host {
      display: block;
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
      color: var(--primary-text-color);
      /* The frontend turns pointer events on for features. Taps are for the
         tile, apart from on links. */
      pointer-events: none !important;
    }
    :host([hidden]) {
      display: none;
    }
    ha-markdown {
      overflow-wrap: break-word;
    }
    hui-markdown-text-contain {
      width: 100%;
      height: var(--feature-height, 42px);
      line-height: var(--ha-line-height-condensed);
      text-align: center;
      /* The frontend gives these fixed sizes, which wouldn't scale. */
      --ha-font-size-xl: 1.25em;
      --ha-font-size-s: 0.85em;
    }
    .error {
      color: var(--error-color);
      overflow-wrap: anywhere;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "hui-markdown-card-feature": HuiMarkdownCardFeature;
  }
}
