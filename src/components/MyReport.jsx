import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, X } from "lucide-react";
import LeadCaptureForm from "./LeadCaptureForm";
import ToolLogo from "./tools/ToolLogo";
import toolDirectory from "../data/toolDirectory.json";
import { sortedPhases } from "../lib/taskVisuals";
import { savedToolRecords } from "./tools/toolReport";
import { exportSavedReport } from "./TaskDetailOverlay";

const tools = toolDirectory.tools ?? [];

function scenarioRecords(ids) {
  return sortedPhases.flatMap((phase) =>
    phase.tasks.flatMap((task) => (task.scenarios ?? []).filter((s) => ids.has(s.id)).map((scenario) => ({ phase, task, scenario }))),
  );
}

// One list row that deletes when swiped (dragged) to the left.
function SwipeRow({ onRemove, children }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0, marginBottom: 0, transition: { duration: 0.2 } }}
      className="relative mb-2.5 overflow-hidden rounded-2xl"
    >
      <div className="absolute inset-0 flex items-center justify-end rounded-2xl bg-red-100 pr-5 font-body text-xs font-extrabold uppercase tracking-[0.14em] text-red-600">
        Remove
      </div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.7, right: 0 }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -90 || info.velocity.x < -600) onRemove();
        }}
        className="relative flex cursor-grab items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 active:cursor-grabbing"
      >
        {children}
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove"
          onPointerDownCapture={(e) => e.stopPropagation()}
          className="shrink-0 rounded-full p-1.5 text-slate-300 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X size={14} />
        </button>
      </motion.div>
    </motion.li>
  );
}

function Section({ title, count, children }) {
  if (!count) return null;
  return (
    <section className="mt-4 first:mt-3">
      <p className="mb-2 font-body text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-400">
        {title} · {count}
      </p>
      <ul>
        <AnimatePresence initial={false}>{children}</AnimatePresence>
      </ul>
    </section>
  );
}

/**
 * The single "My Report" for the whole site: use cases added on the Use Cases pages and
 * tools added on the AI Tools page live in one list and download as one report (tools at the end).
 * report = { savedScenarioIds, savedToolIds, toggleScenario, toggleTool, clearAll }
 */
export default function MyReport({ report, className = "", buttonClassName = "" }) {
  const [open, setOpen] = useState(false);
  const [gate, setGate] = useState(false);
  const useCases = useMemo(() => scenarioRecords(report.savedScenarioIds), [report.savedScenarioIds]);
  const toolList = useMemo(() => savedToolRecords(report.savedToolIds, tools), [report.savedToolIds]);
  const total = useCases.length + toolList.length;

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 font-body font-extrabold text-[var(--color-brand)] transition hover:-translate-y-0.5 ${buttonClassName}`}
      >
        <FileText size={17} strokeWidth={2.1} />
        My Report
        <span className="rounded-full bg-[var(--color-brand)] px-2 py-0.5 text-[11px] text-white">{total}</span>
      </button>

      {open && (
        <>
          <button type="button" aria-label="Close my report panel" onClick={() => setOpen(false)} className="fixed inset-0 z-20 cursor-default" />
          <div className="absolute right-0 top-[calc(100%+12px)] z-30 w-[360px] max-w-[calc(100vw-32px)] rounded-3xl border border-white/85 bg-white p-5 shadow-[0_26px_70px_rgba(48,58,86,0.18)]">
            <div className="flex items-center justify-between">
              <p className="font-body text-[13px] font-extrabold uppercase tracking-[0.18em] text-slate-500">My Report</p>
              <div className="flex items-center gap-3">
                {total > 0 && (
                  <button type="button" onClick={report.clearAll} className="font-body text-xs font-bold text-slate-500 underline underline-offset-4 hover:text-red-600">
                    Clear all
                  </button>
                )}
                <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-slate-400 hover:text-slate-700">
                  <X size={16} />
                </button>
              </div>
            </div>

            {total === 0 ? (
              <p className="mt-3 font-body text-sm font-semibold leading-6 text-slate-500">
                Nothing here yet. Press “Add to my report” on a use case, or on a tool in AI Tools.
              </p>
            ) : (
              <>
                <p className="mt-1 font-body text-xs text-slate-400">Swipe left to remove an item.</p>
                <div className="max-h-[360px] overflow-y-auto overflow-x-hidden pr-1">
                  <Section title="Use cases" count={useCases.length}>
                    {useCases.map(({ phase, task, scenario }) => (
                      <SwipeRow key={scenario.id} onRemove={() => report.toggleScenario(scenario.id)}>
                        <div className="min-w-0 flex-1">
                          <p className="font-body text-sm font-bold leading-5 text-slate-900">{scenario.label || scenario.name}</p>
                          <p className="mt-0.5 font-body text-[11px] font-semibold leading-4 text-slate-500">
                            {phase.order}. {phase.shortName ?? phase.label} · {task.label}
                          </p>
                        </div>
                      </SwipeRow>
                    ))}
                  </Section>
                  <Section title="AI tools" count={toolList.length}>
                    {toolList.map((tool) => (
                      <SwipeRow key={tool.id} onRemove={() => report.toggleTool(tool.id)}>
                        <ToolLogo tool={tool} size={34} />
                        <p className="min-w-0 flex-1 truncate font-body text-sm font-bold text-slate-900">{tool.name}</p>
                      </SwipeRow>
                    ))}
                  </Section>
                </div>
              </>
            )}

            <button
              type="button"
              onClick={() => setGate(true)}
              disabled={total === 0}
              className="mt-4 w-full rounded-full bg-[var(--color-brand)] px-4 py-3 font-body text-xs font-extrabold uppercase tracking-[0.16em] text-white shadow-[0_14px_30px_rgba(25,52,160,0.20)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Download my report
            </button>
            <p className="mt-2.5 font-body text-xs leading-5 text-slate-400">One report: use cases first, AI tools at the end.</p>
          </div>
        </>
      )}

      <AnimatePresence>
        {gate && (
          <div
            className="fixed inset-0 z-[130] flex items-center justify-center bg-[rgba(20,24,38,0.45)] p-6 backdrop-blur-sm"
            onClick={(e) => e.target === e.currentTarget && setGate(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              className="relative w-full max-w-[480px] rounded-3xl bg-white p-9 shadow-[0_30px_80px_rgba(25,52,160,0.35)]"
            >
              <button type="button" onClick={() => setGate(false)} aria-label="Close" className="absolute right-5 top-5 text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
              <LeadCaptureForm
                title="A couple of details before your report"
                submitLabel="Download my report"
                onSubmit={(contact) => {
                  console.info("Report requested by:", contact);
                  exportSavedReport(useCases, contact, toolList);
                  setGate(false);
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
