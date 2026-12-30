/** The frontend's element around one feature. */
const WRAPPER_TAG = "hui-card-feature";

/** The frontend's grid around all the features in one place on the card. */
const GROUP_TAG = "hui-card-features";

const hiddenWrappers = new WeakSet<Element>();

/** Nothing shows, so its padding has to go too. */
const EMPTY_GROUP = [["display", "none"]] as const;

/** One feature shows, so it gets the full width, with no divider beside it. */
const SINGLE_GROUP = [
  ["grid-template-columns", "minmax(0, 1fr)"],
  ["--ha-card-feature-divider", "none"],
  ["--ha-card-feature-divider-inset", "0px"],
] as const;

const shadowHost = (node: Node, tag: string): HTMLElement | undefined => {
  const root = node.getRootNode();

  if (!(root instanceof ShadowRoot)) return undefined;

  const { host } = root;

  return host instanceof HTMLElement && host.localName === tag
    ? host
    : undefined;
};

/** Lays the group out as if the hidden features weren't in it. */
const updateGroup = (group: HTMLElement): void => {
  for (const [name] of [...EMPTY_GROUP, ...SINGLE_GROUP]) {
    group.style.removeProperty(name);
  }

  const wrappers = [...(group.shadowRoot?.querySelectorAll(WRAPPER_TAG) ?? [])];

  const shown = wrappers.filter((wrapper) => !hiddenWrappers.has(wrapper));

  if (shown.length === wrappers.length || shown.length > 1) return;

  for (const [name, value] of shown.length === 0 ? EMPTY_GROUP : SINGLE_GROUP) {
    group.style.setProperty(name, value);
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
    // A feature added next to this one has to bring the group back.
    this._observer = new MutationObserver(() => updateGroup(group));
    this._observer.observe(group.shadowRoot, { childList: true });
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
