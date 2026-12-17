import type { ActivePopupPayload } from "../types";

export type PopupFetchDisposition =
  | { kind: "clear" }
  | { kind: "ignore_submitted"; sessionKey: string }
  | { kind: "preserve_active"; sessionKey: string }
  | {
      kind: "initialize_new";
      sessionKey: string;
      payload: ActivePopupPayload;
    };

export function resolvePopupSessionKey(
  payload: Pick<ActivePopupPayload, "session_id" | "triggered_at"> & {
    task: { id: string };
  }
): string {
  const explicit = payload.session_id?.trim();
  if (explicit) {
    return explicit;
  }
  return `${payload.task.id}@${payload.triggered_at}`;
}

/**
 * Determines how HUD / Break Overlay windows should handle an `ActivePopupPayload`
 * fetched on mount, `hud-payload-updated`, startup retry poll, or `visibilitychange`.
 *
 * On macOS, swiping across Desktop Spaces / Full Screen App Spaces with the trackpad
 * (or toggling Mission Control) toggles `WKWebView` occlusion and fires `visibilitychange`
 * (`hidden` -> `visible`). Returning `preserve_active` when `sessionKey === activeSessionKey`
 * guarantees an in-progress guided exercise, open form-guide drawer, or expanded HUD size
 * is never reset back to the unstarted prompt state.
 */
export function decidePopupFetchDisposition(params: {
  incoming: ActivePopupPayload | null;
  activeSessionKey: string | null;
  submittedSessionKey: string | null;
}): PopupFetchDisposition {
  const { incoming, activeSessionKey, submittedSessionKey } = params;
  if (!incoming) {
    return { kind: "clear" };
  }

  const sessionKey = resolvePopupSessionKey(incoming);
  if (submittedSessionKey === sessionKey) {
    return { kind: "ignore_submitted", sessionKey };
  }
  if (activeSessionKey === sessionKey) {
    return { kind: "preserve_active", sessionKey };
  }

  return {
    kind: "initialize_new",
    sessionKey,
    payload: incoming,
  };
}
