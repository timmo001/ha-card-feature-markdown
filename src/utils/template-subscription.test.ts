import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  TemplateConnection,
  TemplateMessage,
} from "./template-subscription";
import { TemplateSubscription } from "./template-subscription";

const settle = () =>
  new Promise((resolve) => {
    setTimeout(resolve);
  });

describe("TemplateSubscription", () => {
  const onResult = vi.fn<(text: string) => void>();
  const onError = vi.fn<(message: string) => void>();
  const unsubscribe = vi.fn<() => Promise<void>>();

  const subscribeMessage = vi.fn<TemplateConnection["subscribeMessage"]>();

  const connection: TemplateConnection = { subscribeMessage };

  let subscription: TemplateSubscription;

  const start = (template: string) => {
    subscription.start({
      connection,
      template,
      variables: { config: { type: "custom:test", content: template } },
    });
  };

  const send = (call: number, message: TemplateMessage) => {
    subscribeMessage.mock.calls[call]?.[0](message);
  };

  beforeEach(() => {
    vi.resetAllMocks();
    unsubscribe.mockResolvedValue();
    subscribeMessage.mockResolvedValue(unsubscribe);
    subscription = new TemplateSubscription(onResult, onError);
  });

  it("subscribes once for the same template", () => {
    start("a");
    start("a");

    expect(subscribeMessage).toHaveBeenCalledTimes(1);
  });

  it("drops the old subscription when the template changes", async () => {
    start("a");
    start("b");
    await settle();

    expect(subscribeMessage).toHaveBeenCalledTimes(2);
    expect(unsubscribe).toHaveBeenCalledTimes(1);

    send(0, { result: "old" });
    send(1, { result: "new" });
    expect(onResult.mock.calls).toEqual([["new"]]);
  });

  it("subscribes again after it was stopped", async () => {
    start("a");
    subscription.stop();
    await settle();
    expect(unsubscribe).toHaveBeenCalledTimes(1);

    start("a");
    expect(subscribeMessage).toHaveBeenCalledTimes(2);
  });

  it("doesn't send a refused template again", async () => {
    subscribeMessage.mockRejectedValue({ message: "bad template" });
    start("a");
    await settle();
    start("a");

    expect(onError.mock.calls).toEqual([["bad template"]]);
    expect(subscribeMessage).toHaveBeenCalledTimes(1);
  });

  it("turns typed results into text", () => {
    start("a");
    send(0, { result: 0 });
    send(0, { result: null });
    send(0, { result: [1, 2] });

    expect(onResult.mock.calls).toEqual([["0"], [""], ["[1,2]"]]);
  });
});
