// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { FeatureHider } from "./feature-hider";

const addWrapper = (group: HTMLElement): HTMLElement => {
  const wrapper = document.createElement("hui-card-feature");

  wrapper.attachShadow({ mode: "open" });
  group.shadowRoot?.append(wrapper);

  return wrapper;
};

const addFeature = (wrapper: HTMLElement): HTMLElement => {
  const feature = document.createElement("div");

  wrapper.shadowRoot?.append(feature);

  return feature;
};

/** Two columns with the frontend's classes, as below an inline feature. */
const addColumns = (group: HTMLElement): Element[] => {
  const wrappers = [...(group.shadowRoot?.children ?? [])];

  group.setAttribute("columns", "2");

  for (const [index, wrapper] of wrappers.entries()) {
    const first = index % 2 === 0;

    wrapper.classList.toggle("divided", !first);
    wrapper.classList.toggle("wide", first && index === wrappers.length - 1);
  }

  return wrappers;
};

const classes = (wrappers: Element[]): string[] =>
  wrappers.map((wrapper) => wrapper.className);

const addGroup = (): HTMLElement => {
  const group = document.createElement("hui-card-features");

  group.attachShadow({ mode: "open" });
  document.body.append(group);

  return group;
};

describe("FeatureHider", () => {
  let group: HTMLElement;
  let wrapper: HTMLElement;
  let feature: HTMLElement;
  let hider: FeatureHider;

  beforeEach(() => {
    document.body.replaceChildren();
    group = addGroup();
    wrapper = addWrapper(group);
    feature = addFeature(wrapper);
    hider = new FeatureHider(feature);
  });

  it("hides the wrapper and the group when it's the only feature", () => {
    hider.update(true);

    expect(feature.hidden).toBe(true);
    expect(wrapper.style.display).toBe("none");
    expect(group.style.display).toBe("none");
  });

  it("shows everything again when there's text", () => {
    hider.update(true);
    hider.update(false);

    expect(feature.hidden).toBe(false);
    expect(wrapper.style.display).toBe("");
    expect(group.style.display).toBe("");
  });

  it("leaves other features alone", () => {
    const other = addWrapper(group);

    hider.update(true);

    expect(wrapper.style.display).toBe("none");
    expect(other.style.display).toBe("");
    expect(group.style.display).toBe("");
  });

  it("gives the only feature left the full width, until there's text", () => {
    addWrapper(group);

    const wrappers = addColumns(group);

    hider.update(true);
    expect(classes(wrappers.slice(1))).toEqual(["wide"]);

    hider.update(false);
    expect(classes(wrappers)).toEqual(["", "divided"]);
  });

  it("moves the features left into its place, until there's text", () => {
    addWrapper(group);
    addWrapper(group);

    const wrappers = addColumns(group);

    hider.update(true);
    expect(classes(wrappers.slice(1))).toEqual(["", "divided"]);

    hider.update(false);
    expect(classes(wrappers)).toEqual(["", "divided", "wide"]);
  });

  it("counts again when the number of columns changes", async () => {
    addWrapper(group);
    addWrapper(group);

    const wrappers = addColumns(group);

    hider.update(true);
    group.setAttribute("columns", "1");
    await new Promise((resolve) => {
      setTimeout(resolve);
    });

    expect(classes(wrappers.slice(1))).toEqual(["", "wide"]);
  });

  it("brings the group back when a feature is added to it", async () => {
    hider.update(true);
    addWrapper(group);
    await new Promise((resolve) => {
      setTimeout(resolve);
    });

    expect(wrapper.style.display).toBe("none");
    expect(group.style.display).toBe("");
  });

  it("keeps the group hidden until one of two empty features has text", () => {
    const second = new FeatureHider(addFeature(addWrapper(group)));

    hider.update(true);
    second.update(true);
    expect(group.style.display).toBe("none");

    second.update(false);
    expect(group.style.display).toBe("");
    expect(wrapper.style.display).toBe("none");
  });

  it("restores the old place when the feature is moved", () => {
    const newGroup = addGroup();
    const newWrapper = addWrapper(newGroup);

    hider.update(true);
    newWrapper.shadowRoot?.append(feature);
    hider.update(true);

    expect(wrapper.style.display).toBe("");
    expect(group.style.display).toBe("");
    expect(newWrapper.style.display).toBe("none");
    expect(newGroup.style.display).toBe("none");
  });

  it("only hides the feature when the frontend's elements aren't there", () => {
    const parent = document.createElement("div");
    const alone = document.createElement("div");

    parent.append(alone);
    document.body.append(parent);
    new FeatureHider(alone).update(true);

    expect(alone.hidden).toBe(true);
    expect(parent.style.display).toBe("");
  });
});
