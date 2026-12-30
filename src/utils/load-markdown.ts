interface CardHelpers {
  createCardElement(config: { type: string; content: string }): HTMLElement;
}

declare global {
  interface Window {
    loadCardHelpers?: () => Promise<CardHelpers>;
  }
}

/**
 * Waits for the frontend's `ha-markdown`. It only loads with something that
 * uses it, so make a Markdown card, which is never added to the page.
 */
export const loadMarkdown = async (): Promise<void> => {
  if (!customElements.get("ha-markdown")) {
    const helpers = await window.loadCardHelpers?.();

    helpers?.createCardElement({ type: "markdown", content: " " });
  }

  await customElements.whenDefined("ha-markdown");
};
