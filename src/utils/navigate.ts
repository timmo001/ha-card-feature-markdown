/**
 * Opens links to other Home Assistant pages without reloading the frontend.
 *
 * The frontend does this from a listener on the window, but the tile keeps
 * clicks on its features to itself, so they never get that far.
 */
export const followInAppLink = (ev: MouseEvent): void => {
  if (
    ev.defaultPrevented ||
    ev.button !== 0 ||
    ev.metaKey ||
    ev.ctrlKey ||
    ev.shiftKey
  ) {
    return;
  }

  const anchor = ev
    .composedPath()
    .find((node) => node instanceof HTMLAnchorElement);

  if (
    !anchor?.href ||
    anchor.target ||
    anchor.hasAttribute("download") ||
    anchor.origin !== window.location.origin
  ) {
    return;
  }

  ev.preventDefault();
  window.history.pushState(null, "", anchor.href);
  window.dispatchEvent(
    new CustomEvent("location-changed", { detail: { replace: false } })
  );
};
