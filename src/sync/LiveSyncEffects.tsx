import { useEffect, useRef } from "react";
import { useAppStore } from "@/state/store";
import { fetchIfChanged } from "./livePoll";
import { startLiveBridge } from "./liveBridge";

/**
 * Polls a remote JSON file or subscribes to the local bridge via SSE, depending on `liveMode`.
 */
export function LiveSyncEffects() {
  const liveMode = useAppStore((s) => s.liveMode);
  const liveUrl = useAppStore((s) => s.liveUrl);
  const liveIntervalMs = useAppStore((s) => s.liveIntervalMs);
  const liveBridgeBase = useAppStore((s) => s.liveBridgeBase);

  const lastHash = useRef<string | null>(null);

  useEffect(() => {
    lastHash.current = null;
  }, [liveUrl, liveMode]);

  useEffect(() => {
    if (liveMode !== "bridge") return;
    return startLiveBridge(liveBridgeBase, (t) => {
      try {
        useAppStore.getState().reconcileLiveSchema(t);
      } catch (e) {
        console.error("Live bridge reconcile failed:", e);
      }
    });
  }, [liveMode, liveBridgeBase]);

  useEffect(() => {
    if (liveMode !== "poll") return;
    const tick = () => {
      void (async () => {
        const url = useAppStore.getState().liveUrl;
        try {
          const r = await fetchIfChanged(url, lastHash.current);
          if (r) {
            lastHash.current = r.hash;
            useAppStore.getState().reconcileLiveSchema(r.text);
          }
        } catch (e) {
          console.error("Live poll error:", e);
        }
      })();
    };
    void tick();
    const id = window.setInterval(tick, liveIntervalMs);
    return () => window.clearInterval(id);
  }, [liveMode, liveUrl, liveIntervalMs]);

  return null;
}
