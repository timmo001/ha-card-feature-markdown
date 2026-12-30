// @vitest-environment happy-dom
import { html, LitElement } from "lit";
import { property, query } from "lit/decorators.js";
import { beforeEach, describe, expect, it } from "vitest";
import type { TemplateMessage } from "../utils/template-subscription";
import { HuiMarkdownCardFeature } from "./hui-markdown-card-feature";

/** Counts the draws of the stand-in for the frontend's `ha-markdown`. */
let draws = 0;

/** Lets the test decide when `ha-markdown` has drawn its content. */
let draw: () => void = () => undefined;

class FakeMarkdown extends LitElement {
  @property({ attribute: false }) public content = "";

  @query("ha-markdown-element") private _element?: HTMLElement;

  private _drawing: Promise<void> = Promise.resolve();

  protected async getUpdateComplete(): Promise<boolean> {
    const result = await super.getUpdateComplete();

    await this._drawing;

    return result;
  }

  protected render() {
    return html`<ha-markdown-element></ha-markdown-element>`;
  }

  protected updated(): void {
    const { _element: element, content } = this;

    draws += 1;
    this._drawing = new Promise((resolve) => {
      draw = () => {
        if (element) element.innerHTML = content;
        resolve();
      };
    });
  }
}

customElements.define("ha-markdown", FakeMarkdown);

const settle = async (): Promise<void> => {
  await new Promise((resolve) => {
    setTimeout(resolve);
  });
};

describe("HuiMarkdownCardFeature", () => {
  let feature: HuiMarkdownCardFeature;
  let send: (message: TemplateMessage) => void;

  const show = async (result: string): Promise<void> => {
    send({ result });
    await settle();
  };

  beforeEach(async () => {
    draws = 0;
    document.body.replaceChildren();
    feature = new HuiMarkdownCardFeature();
    feature.setConfig({
      type: "custom:hui-markdown-card-feature",
      content: "{{ text }}",
    });
    feature.hass = {
      connection: {
        subscribeMessage: async (callback) => {
          send = callback;

          return async () => undefined;
        },
      },
    };
    document.body.append(feature);
    await settle();
  });

  it("stays hidden until the text is drawn", async () => {
    await show("Hello");
    expect(feature.hidden).toBe(true);

    draw();
    await settle();
    expect(feature.hidden).toBe(false);
  });

  it("stays hidden for text that draws nothing", async () => {
    await show("<!-- only a comment -->");
    draw();
    await settle();
    expect(feature.hidden).toBe(true);

    await show("Hello");
    draw();
    await settle();
    expect(feature.hidden).toBe(false);
  });

  it("hides again as soon as there's no text", async () => {
    await show("Hello");
    draw();
    await settle();
    await show("");
    expect(feature.hidden).toBe(true);

    await show("Hello again");
    expect(feature.hidden).toBe(true);
  });

  it("doesn't draw the same text again", async () => {
    await show("Hello");
    draw();
    await settle();
    await show("Hello");
    expect(draws).toBe(1);
  });
});
