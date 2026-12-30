import type { UnsubscribeFunc } from "home-assistant-js-websocket";
import type { MarkdownCardFeatureConfig } from "../ha/types";

type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

interface TemplateVariables {
  config: MarkdownCardFeatureConfig;
  user?: string;
  entity?: string;
}

interface RenderTemplateCommand {
  type: "render_template";
  template: string;
  variables: TemplateVariables;
  strict: boolean;
  report_errors: boolean;
}

/** The part of the frontend's connection this uses. */
export interface TemplateConnection {
  subscribeMessage(
    callback: (message: TemplateMessage) => void,
    message: RenderTemplateCommand
  ): Promise<UnsubscribeFunc>;
}

interface TemplateRequest {
  connection: TemplateConnection;
  template: string;
  variables: TemplateVariables;
}

export type TemplateMessage =
  { result: JsonValue } | { error: string; level: "ERROR" | "WARNING" };

interface CommandError {
  message: string;
}

interface ActiveSubscription {
  connection: TemplateConnection;
  key: string;
  unsubscribe?: Promise<UnsubscribeFunc | undefined>;
}

/** Templates return native types, so a number, list or nothing can arrive. */
const resultToText = (result: JsonValue): string => {
  if (result === null) return "";

  return result instanceof Object ? JSON.stringify(result) : String(result);
};

/** Keeps at most one live `render_template` subscription. */
export class TemplateSubscription {
  private _active?: ActiveSubscription;

  constructor(
    private _onResult: (text: string) => void,
    private _onError: (message: string) => void
  ) {}

  /**
   * Subscribes, unless the same template is already subscribed. A template
   * Home Assistant refused counts too, so it isn't sent again on every update.
   */
  public start({ connection, template, variables }: TemplateRequest): void {
    const key = JSON.stringify([template, variables]);

    if (this._active?.connection === connection && this._active.key === key) {
      return;
    }

    this.stop();

    const active: ActiveSubscription = { connection, key };

    this._active = active;
    active.unsubscribe = connection
      .subscribeMessage(
        (message) => {
          if (this._active !== active) return;

          if ("result" in message) {
            this._onResult(resultToText(message.result));
          } else if (message.level === "ERROR") {
            this._onError(message.error);
          }
        },
        {
          type: "render_template",
          template,
          variables,
          strict: true,
          report_errors: true,
        }
      )
      .catch((error: CommandError) => {
        if (this._active === active) this._onError(error.message);

        return undefined;
      });
  }

  public stop(): void {
    const active = this._active;

    this._active = undefined;
    // Fails when the connection has gone, and the subscription with it.
    active?.unsubscribe
      ?.then((unsubscribe) => unsubscribe?.())
      .catch(() => undefined);
  }
}
