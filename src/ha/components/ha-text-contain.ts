import type { PropertyValues } from "lit";
import { css, html, LitElement } from "lit";
import { customElement, property, query } from "lit/decorators.js";

/**
 * A container that shrinks its slotted content's `font-size` to fit its
 * available width and height, without wrapping.
 *
 * Measures slotted content against the host's `clientWidth` / `clientHeight`
 * and scales font-size proportionally between `min-size` and `max-size`. The
 * content is re-fitted whenever the host resizes. Call `fit()` when the slotted
 * content changes.
 *
 * This is the frontend's `ha-text-contain` under a name of its own. The State
 * card feature defines that name too, and the browser only allows a name once.
 */
@customElement("hui-markdown-text-contain")
export class HaTextContain extends LitElement {
  /** Minimum font size in pixels. Content will not shrink below this. */
  @property({ type: Number, attribute: "min-size" })
  public minSize?: number;

  /** Maximum font size in pixels. Content starts at this size. */
  @property({ type: Number, attribute: "max-size" })
  public maxSize?: number;

  @query(".content") private _content?: HTMLDivElement;

  private _resizeObserver?: ResizeObserver;

  private _scheduled = false;

  public connectedCallback(): void {
    super.connectedCallback();
    this._resizeObserver = new ResizeObserver(() => this.fit());
    this._resizeObserver.observe(this);
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    this._resizeObserver?.disconnect();
    this._resizeObserver = undefined;
  }

  protected firstUpdated(changedProps: PropertyValues<this>) {
    super.firstUpdated(changedProps);
    this.fit();
  }

  protected updated(changedProps: PropertyValues<this>) {
    super.updated(changedProps);

    if (changedProps.has("minSize") || changedProps.has("maxSize")) {
      this.fit();
    }
  }

  public fit() {
    if (this._scheduled) return;
    this._scheduled = true;
    requestAnimationFrame(() => {
      this._scheduled = false;
      this._fitText();
    });
  }

  private _fitText() {
    const content = this._content;
    const { minSize, maxSize } = this;

    if (!content || minSize === undefined || maxSize === undefined) return;

    const scaleRaw = getComputedStyle(this)
      .getPropertyValue("--ha-font-size-scale")
      .trim();

    const fontScale = Number(scaleRaw) || 1;
    const scaledMin = minSize * fontScale;
    const scaledMax = maxSize * fontScale;

    content.style.fontSize = `${scaledMax}px`;

    const containerWidth = this.clientWidth;
    const containerHeight = this.clientHeight;
    const contentWidth = content.scrollWidth;
    const contentHeight = content.scrollHeight;

    if (!containerWidth || !contentWidth) return;

    const scale = Math.min(
      1,
      containerWidth / contentWidth,
      containerHeight / contentHeight
    );

    if (scale >= 1) {
      content.style.fontSize = `${scaledMax}px`;

      return;
    }

    content.style.fontSize = `${Math.max(scaledMin, scaledMax * scale)}px`;
  }

  protected render() {
    return html`<div class="content"><slot></slot></div>`;
  }

  static styles = css`
    :host {
      display: flex;
      /* text too tall to fit loses its end, not its start */
      align-items: safe center;
      justify-content: center;
      overflow: hidden;
      min-width: 0;
      min-height: 0;
    }
    .content {
      display: inline-block;
      white-space: nowrap;
      max-width: 100%;
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "hui-markdown-text-contain": HaTextContain;
  }
}
