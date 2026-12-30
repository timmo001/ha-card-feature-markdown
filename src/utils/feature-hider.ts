/** The frontend's element around one feature. */
const WRAPPER_TAG = "hui-card-feature";

/** The frontend's grid around all the features in one place on the card. */
const GROUP_TAG = "hui-card-features";

const hiddenWrappers = new WeakSet<Element>();

const shadowHost = (node: Node, tag: string): HTMLElement | undefined => {
  const root = node.getRootNode();

  if (!(root instanceof ShadowRoot)) return undefined;

  const { host } = root;

  return host instanceof HTMLElement && host.localName === tag
    ? host
    : undefined;
};

/**
 * Lays the group out as if the hidden features weren't in it.
 *
 * The frontend's classes say which features get a divider and which one the
 * full width, by their place in the list. This counts only what shows. With
 * nothing hidden, it gives the frontend's own classes.
 */
const updateGroup = (group: HTMLElement): void => {
  const wrappers = [...(group.shadowRoot?.querySelectorAll(WRAPPER_TAG) ?? [])];

  const shown = wrappers.filter((wrapper) => !hiddenWrappers.has(wrapper));

  const columns = Math.max(Number(group.getAttribute("columns")), 1);

  // The group has padding, which has to go too when nothing shows.
  if (shown.length === 0 && wrappers.length > 0) {
    group.style.display = "none";
  } else {
    group.style.removeProperty("display");
  }

  for (const [index, wrapper] of shown.entries()) {
    const firstColumn = index % columns === 0;

    wrapper.classList.toggle("divided", !firstColumn);
    wrapper.classList.toggle("wide", firstColumn && index === shown.length - 1);
  }
};

/**
 * Hides a card feature without leaving its row, gap or padding behind.
 *
 * The frontend has no way to ask for this, so it hides the frontend's own
 * elements around the feature. If those aren't found, only the feature is
 * hidden and an empty row is left.
 */
export class FeatureHider {
  private _wrapper?: HTMLElement;

  private _group?: HTMLElement;

  private _observer?: MutationObserver;

  constructor(private _feature: HTMLElement) {}

  public update(hidden: boolean): void {
    this._feature.toggleAttribute("hidden", hidden);

    if (!hidden) {
      this.release();

      return;
    }

    const wrapper = shadowHost(this._feature, WRAPPER_TAG);

    if (!wrapper || wrapper === this._wrapper) return;

    this.release();
    this._wrapper = wrapper;
    hiddenWrappers.add(wrapper);
    wrapper.style.display = "none";

    const group = shadowHost(wrapper, GROUP_TAG);

    if (!group?.shadowRoot) return;

    this._group = group;
    updateGroup(group);
    // A feature added next to this one has to bring the group back, and the
    // frontend sets its own classes when the features or columns change.
    this._observer = new MutationObserver(() => updateGroup(group));
    this._observer.observe(group.shadowRoot, { childList: true });
    this._observer.observe(group, { attributeFilter: ["columns"] });
  }

  /** Puts the frontend's elements back as they were. */
  public release(): void {
    this._observer?.disconnect();
    this._observer = undefined;

    if (this._wrapper) {
      hiddenWrappers.delete(this._wrapper);
      this._wrapper.style.removeProperty("display");
    }

    if (this._group) updateGroup(this._group);
    this._wrapper = undefined;
    this._group = undefined;
  }
}
