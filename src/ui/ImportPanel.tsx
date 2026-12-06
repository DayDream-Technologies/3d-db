import { useState } from "react";
import { useAppStore, type LiveMode } from "@/state/store";
import { LearnLink } from "./LearnLink";
import { DocModal } from "./DocModal";
import { FileText } from "lucide-react";

const DOCS: { label: string; path: string }[] = [
  { label: "Schema JSON format", path: `docs/SCHEMA_FORMAT.md` },
  { label: "Agent + live sync", path: `docs/AGENT_INTEGRATION.md` },
  { label: "Supabase / Postgres", path: `docs/IMPORT_SUPABASE.md` },
  { label: "Postgres", path: `docs/IMPORT_POSTGRES.md` },
  { label: "MySQL", path: `docs/IMPORT_MYSQL.md` },
  { label: "MongoDB", path: `docs/IMPORT_MONGODB.md` },
];

export function ImportPanel() {
  const importMode = useAppStore((s) => s.importMode);
  const importText = useAppStore((s) => s.importText);
  const setImportMode = useAppStore((s) => s.setImportMode);
  const setImportText = useAppStore((s) => s.setImportText);
  const applyImport = useAppStore((s) => s.applyImport);
  const loadSample = useAppStore((s) => s.loadSample);

  const liveMode = useAppStore((s) => s.liveMode);
  const liveUrl = useAppStore((s) => s.liveUrl);
  const liveIntervalMs = useAppStore((s) => s.liveIntervalMs);
  const liveBridgeBase = useAppStore((s) => s.liveBridgeBase);
  const setLiveMode = useAppStore((s) => s.setLiveMode);
  const setLiveUrl = useAppStore((s) => s.setLiveUrl);
  const setLiveIntervalMs = useAppStore((s) => s.setLiveIntervalMs);
  const setLiveBridgeBase = useAppStore((s) => s.setLiveBridgeBase);

  const [openDoc, setOpenDoc] = useState<{
    title: string;
    path: string;
  } | null>(null);

  const setMode = (m: LiveMode) => setLiveMode(m);

  return (
    <div className="space-y-3 p-3 text-sm">
      <div className="rounded border border-slate-700 bg-slate-900/40 p-2">
        <div className="mb-1.5 text-xs font-semibold text-slate-400">Live</div>
        <div className="flex flex-wrap gap-1">
          {(
            [
              ["off", "Off"],
              ["poll", "Poll JSON URL"],
              ["bridge", "Local bridge (SSE)"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`rounded px-2 py-1 text-[11px] font-medium ${
                liveMode === id
                  ? "bg-sky-700 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
              onClick={() => setMode(id)}
            >
              {label}
            </button>
          ))}
        </div>
        {liveMode === "poll" && (
          <div className="mt-2 space-y-1.5 text-[11px]">
            <label className="block text-slate-500">Schema URL (path or full URL)</label>
            <input
              type="text"
              className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-200"
              value={liveUrl}
              onChange={(e) => setLiveUrl(e.target.value)}
              placeholder="/samples/live.json"
            />
            <label className="flex items-center gap-2 text-slate-500">
              Interval (ms)
              <input
                type="number"
                min={500}
                step={100}
                className="w-24 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 font-mono"
                value={liveIntervalMs}
                onChange={(e) => setLiveIntervalMs(Number(e.target.value))}
              />
            </label>
            <p className="text-slate-600">
              The viewer fetches the URL, hashes the body, and re-imports when it
              changes. For agents, the canonical file is often{" "}
              <code className="text-slate-500">public/samples/live.json</code> while you
              work locally.
            </p>
          </div>
        )}
        {liveMode === "bridge" && (
          <div className="mt-2 space-y-1.5 text-[11px]">
            <label className="block text-slate-500">Bridge base URL (no /events)</label>
            <input
              type="text"
              className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-200"
              value={liveBridgeBase}
              onChange={(e) => setLiveBridgeBase(e.target.value)}
              placeholder="http://127.0.0.1:4176"
            />
            <p className="text-slate-600">
              Run the bridge:{" "}
              <code className="text-slate-500">npx 3d-db serve</code> in this repo, then
              the viewer receives real-time updates via{" "}
              <code className="text-slate-500">GET /events</code>.
            </p>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          className={`flex-1 rounded px-2 py-1.5 text-xs font-medium ${
            importMode === "json"
              ? "bg-sky-700 text-white"
              : "bg-slate-800 text-slate-300 hover:bg-slate-700"
          }`}
          onClick={() => setImportMode("json")}
        >
          JSON
        </button>
        <button
          type="button"
          className={`flex-1 rounded px-2 py-1.5 text-xs font-medium ${
            importMode === "sql"
              ? "bg-sky-700 text-white"
              : "bg-slate-800 text-slate-300 hover:bg-slate-700"
          }`}
          onClick={() => setImportMode("sql")}
        >
          SQL (DDL)
        </button>
      </div>
      <textarea
        className="h-48 w-full resize-y rounded border border-slate-600 bg-slate-950 p-2 font-mono text-xs text-slate-200 placeholder:text-slate-600"
        placeholder={
          importMode === "json"
            ? '{ "name": "My DB", "tables": [ ... ] }'
            : "Paste CREATE TABLE statements..."
        }
        value={importText}
        onChange={(e) => setImportText(e.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
          onClick={() => {
            try {
              applyImport();
            } catch (err) {
              alert(err instanceof Error ? err.message : String(err));
            }
          }}
        >
          Visualize
        </button>
        <button
          type="button"
          className="rounded border border-slate-600 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          onClick={() => setImportText("")}
        >
          Clear
        </button>
        <label className="cursor-pointer rounded border border-slate-600 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800">
          Upload file
          <input
            type="file"
            accept=".json,.sql,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = () =>
                setImportText(typeof r.result === "string" ? r.result : "");
              r.readAsText(f);
            }}
          />
        </label>
      </div>
      <div className="rounded border border-slate-700 bg-slate-900/60 p-2">
        <div className="mb-1 text-xs font-semibold text-slate-400">
          Quick load samples
        </div>
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            className="rounded bg-slate-800 px-2 py-1 text-[11px] hover:bg-slate-700"
            onClick={() =>
              void loadSample("/samples/ecommerce.json").catch(alert)
            }
          >
            E‑commerce
          </button>
          <button
            type="button"
            className="rounded bg-slate-800 px-2 py-1 text-[11px] hover:bg-slate-700"
            onClick={() => void loadSample("/samples/blog.json").catch(alert)}
          >
            Blog
          </button>
          <button
            type="button"
            className="rounded bg-slate-800 px-2 py-1 text-[11px] hover:bg-slate-700"
            onClick={() =>
              void loadSample("/samples/library.json").catch(alert)
            }
          >
            Library
          </button>
          <button
            type="button"
            className="rounded bg-slate-800 px-2 py-1 text-[11px] hover:bg-slate-700"
            onClick={() =>
              void loadSample("/samples/restaurant.json").catch(alert)
            }
          >
            Restaurant
          </button>
          <button
            type="button"
            className="rounded bg-amber-900/60 px-2 py-1 text-[11px] text-amber-200 hover:bg-amber-800/60"
            title="Schema with intentional anti-patterns to test the Tips system"
            onClick={() =>
              void loadSample("/samples/restaurant-antipatterns.json").catch(alert)
            }
          >
            Anti-patterns
          </button>
        </div>
      </div>
      <div>
        <div className="mb-1 text-xs font-semibold text-slate-400">
          Import guides
        </div>
        <ul className="space-y-0.5 text-[11px]">
          {DOCS.map((d) => (
            <li key={d.path} className="list-none">
              <button
                type="button"
                className="inline-flex w-full max-w-sm items-center gap-1.5 rounded px-1.5 py-0.5 text-left text-sky-400 hover:bg-slate-800/80"
                onClick={() =>
                  setOpenDoc({ title: d.label, path: d.path })
                }
              >
                <FileText className="h-3 w-3 shrink-0 opacity-80" />
                {d.label}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          Source files: <code className="text-slate-400">public/docs</code> (also
          in <code className="text-slate-400">docs/</code> in the repository).
        </p>
        <DocModal
          open={openDoc != null}
          title={openDoc?.title ?? ""}
          docPath={openDoc?.path ?? "docs/SCHEMA_FORMAT.md"}
          onClose={() => setOpenDoc(null)}
        />
      </div>
      <div className="rounded border border-slate-700 bg-slate-900/60 p-2">
        <div className="mb-1 text-xs font-semibold text-slate-400">
          New to SQL? Start here
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
          <LearnLink topic="home" label="SQL Tutorial home" />
          <LearnLink topic="createTable" />
          <LearnLink topic="constraints" />
          <LearnLink topic="dataTypes" />
          <LearnLink topic="primaryKey" />
          <LearnLink topic="foreignKey" />
        </div>
      </div>
    </div>
  );
}
