import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import Treemap, { treeStats } from "./Treemap";
import RoleFilter from "./RoleFilter";
import MapLegend from "./MapLegend";
import MyReport from "./MyReport";
import stakeholders from "../data/stakeholders.json";
import { sortedPhases } from "../lib/taskVisuals";

const TOTAL = treeStats(null);

function useMapHeight() {
  const calc = () => Math.max(540, Math.min(900, window.innerHeight - 400));
  const [h, setH] = useState(calc);
  useEffect(() => {
    const on = () => setH(calc());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return h;
}

// "Use Cases" page: the whole project lifecycle as one treemap.
// Pick a role → unrelated tasks/phases disappear and the rest re-pack to fill the screen.
export default function MetroMapState({ selectedStakeholderId, onSelectStakeholder, focusPhaseId, onFocusPhase, onSelectTask, report }) {
  const height = useMapHeight();
  const role = selectedStakeholderId || null;
  const roleLabel = stakeholders.find((s) => s.id === role)?.label;
  const stats = treeStats(role);
  const focus = sortedPhases.find((p) => p.id === focusPhaseId);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-[1400px] px-6 pb-16 pt-4 md:px-10"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-body text-[30px] font-extrabold leading-tight text-[var(--color-brand)] md:text-[36px]">
            Where can AI help in your project?
          </h1>
          <p className="mt-1 font-body text-[15px] text-[var(--color-ink)]/65">
            Pick your role, then open a task to see its use cases and add them to your report.
          </p>
        </div>
        <MyReport report={report} className="shrink-0" buttonClassName="h-14 rounded-2xl border border-[var(--color-hairline)] bg-white px-5 text-sm shadow-[0_10px_30px_rgba(25,52,160,0.10)]" />
      </div>

      <RoleFilter className="mt-6" value={role} onChange={onSelectStakeholder} />

      <div className="mt-5 flex min-h-[28px] flex-wrap items-center justify-between gap-3 font-body text-[13px] text-[var(--color-ink)]/65">
        <nav className="flex items-center gap-1.5" aria-label="Map level">
          <button
            type="button"
            onClick={() => onFocusPhase(null)}
            className={`font-semibold ${focus ? "text-[var(--color-brand)] underline underline-offset-4" : "text-[var(--color-ink)]"}`}
          >
            All phases
          </button>
          {focus && (
            <>
              <ChevronRight size={14} />
              <span className="font-semibold text-[var(--color-ink)]">
                {focus.order}. {focus.label}
              </span>
            </>
          )}
        </nav>
        <p>
          {roleLabel ? (
            <>
              <b className="text-[var(--color-ink)]">{roleLabel}</b>: {stats.tasks} of {TOTAL.tasks} tasks · {stats.useCases} use cases
            </>
          ) : (
            <>
              {TOTAL.tasks} tasks · {TOTAL.phases} phases · {TOTAL.useCases} use cases
            </>
          )}
        </p>
      </div>

      <Treemap
        className="mt-3"
        role={role}
        height={height}
        focusPhaseId={focusPhaseId}
        onFocusPhase={onFocusPhase}
        onSelectTask={onSelectTask}
      />

      <div className="mt-5">
        <MapLegend />
      </div>
    </motion.section>
  );
}
