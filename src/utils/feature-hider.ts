/** The frontend's element around one feature. */
const WRAPPER_TAG = "hui-card-feature";

/** The frontend's grid around all the features in one place on the card. */
const GROUP_TAG = "hui-card-features";

const hiddenWrappers = new WeakSet<Element>();

const hiddenGroups = new WeakSet<Element>();

const shadowHost = (node: Node, tag: string): HTMLElement | undefined => {
  const root = node.getRootNode();

  if (!(root instanceof ShadowRoot)) return undefined;

  const { host } = root;

  return host instanceof HTMLElement && host.localName === tag
    ? host
    : undefined;
};

const setHidden = (
  element: HTMLElement,
  hidden: boolean,
  known: WeakSet<Element>
): void => {
  if (hidden === known.has(element)) return;

  if (hidden) {
    known.add(element);
    element.style.display = "none";
  } else {
    known.delete(element);
    element.style.removeProperty("display");
  }
};

/** The group has padding of its own, so hide it when nothing in it shows. */
const updateGroup = (group: HTMLElement): void => {
  const wrappers = [...(group.shadowRoot?.querySelectorAll(WRAPPER_TAG) ?? [])];

  setHidden(
    group,
    wrappers.length > 0 &&
      wrappers.every((wrapper) => hiddenWrappers.has(wrapper)),
    hiddenGroups
  );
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
    setHidden(wrapper, true, hiddenWrappers);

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

    if (this._wrapper) setHidden(this._wrapper, false, hiddenWrappers);

    if (this._group) updateGroup(this._group);
    this._wrapper = undefined;
    this._group = undefined;
  }
}
