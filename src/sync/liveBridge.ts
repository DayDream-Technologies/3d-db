/**
 * Subscribes to a local 3d-db bridge server (SSE) when liveMode is "bridge".
 * @see public/docs/AGENT_INTEGRATION.md
 */

type LiveBridgeMessage = {
  type: "update";
  text: string;
};

/**
 * @param base — e.g. `http://127.0.0.1:4176` (no trailing slash)
 * @param onJsonText — full JSON file text, same as live.json
 * @returns cleanup
 */
export function startLiveBridge(
  base: string,
  onJsonText: (text: string) => void
): () => void {
  const url = `${base.replace(/\/$/, "")}/events`;
  const es = new EventSource(url);

  es.addEventListener("message", (ev) => {
    if (!ev.data) return;
    try {
      const p = JSON.parse(ev.data) as LiveBridgeMessage;
      if (p.type === "update" && typeof p.text === "string") {
        onJsonText(p.text);
      }
    } catch {
      // ignore bad frames
    }
  });

  return () => {
    es.close();
  };
}
