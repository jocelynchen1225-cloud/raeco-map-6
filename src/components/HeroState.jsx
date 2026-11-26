import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import StatsGrid from "./StatsGrid";
import LandingExtras from "./LandingExtras";
import Treemap, { treeStats, buildTree } from "./Treemap";
import { rolesByIndustry } from "./RoleFilter";
import RecommendedReportModal from "./RecommendedReportModal";
import stakeholders from "../data/stakeholders.json";
import { INDUSTRY_ORDER, INDUSTRY_LABELS } from "../lib/taskVisuals";


function ReportPreview({ role }) {
  const label = stakeholders.find((s) => s.id === role)?.label ?? "All roles";
  const stats = treeStats(role);
  const top = buildTree(role)
    .map((p) => ({ p: p.phase, n: p.tasks.length }))
    .sort((a, b) => b.n - a.n || a.p.order - b.p.order)
    .slice(0, 3);
  return (
    <div className="relative h-[400px]">
      <div className="absolute inset-x-[6%] bottom-8 top-8 -translate-x-5 -rotate-[4deg] rounded-[20px] border border-[var(--color-hairline)] bg-[#F1F3FB] shadow-[0_18px_50px_rgba(25,52,160,0.10)]" />
      <div className="absolute inset-x-[6%] bottom-8 top-8 translate-x-4 rotate-[3deg] rounded-[20px] border border-[var(--color-hairline)] bg-[#E8ECFA] shadow-[0_18px_50px_rgba(25,52,160,0.10)]" />
      <div className="absolute inset-x-[6%] bottom-8 top-8 flex flex-col overflow-hidden rounded-[20px] border border-[var(--color-hairline)] bg-white px-7 py-6 shadow-[0_18px_50px_rgba(25,52,160,0.14)]">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-ink)]/50">AI Implementation Report</span>
        <h3 className="mb-3 mt-1 font-body text-[26px] font-bold leading-tight text-[var(--color-brand)]">{label}</h3>
        {[["Relevant tasks", stats.tasks], ["Use cases to start with", stats.useCases], ...top.map(({ p, n }) => [`${p.order} · ${p.shortName}`, `${n} tasks`])].map(([k, v]) => (
          <div key={k} className="flex justify-between border-t border-[var(--color-hairline)] py-[11px] font-body text-sm">
            <span>{k}</span>
            <b className="text-[var(--color-brand)]">{v}</b>
          </div>
        ))}
        <div className="mt-auto flex flex-col gap-2">
          <i className="block h-2 rounded bg-[#E8ECFA]" />
          <i className="block h-2 w-3/5 rounded bg-[#E8ECFA]" />
        </div>
      </div>
      <p className="absolute inset-x-0 bottom-0 text-center font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--color-ink)]/45">
        Preview of your recommended report
      </p>
    </div>
  );
}

export default function HeroState({ role, onRoleChange, onBuild }) {
  const [showQuestions, setShowQuestions] = useState(false);

  return (
    <section className="relative px-6 md:px-16">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: "easeOut" }} className="mx-auto max-w-[1180px]">
        {/* Part 1 fills exactly one screen (viewport minus the 104px nav); the next part only appears on scroll. */}
        <div className="relative flex min-h-[calc(100svh-104px)] items-center pb-14">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.05fr_.95fr]">
          <div>
            <h1 className="font-body text-[34px] font-bold leading-[1.08] tracking-tight text-[var(--color-brand)] md:text-[50px]">
              An AI Implementation Report for your team
            </h1>
            <p className="mt-4 max-w-[46ch] font-body text-base text-[var(--color-ink)]/65">
              See where AI fits in your day-to-day work, with the tools and use cases behind it.
            </p>

            <label className="mb-5 mt-6 flex items-center gap-3 font-body text-[var(--color-ink)]/65">
              I’m a
              <select
                value={role ?? ""}
                onChange={(e) => onRoleChange(e.target.value || null)}
                className="appearance-none rounded-full bg-[#E8ECFA] bg-[length:12px_8px] bg-[right_16px_center] bg-no-repeat py-3 pl-[18px] pr-10 font-body text-base font-semibold text-[var(--color-brand)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)]"
                style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%231934A0' stroke-width='2'/%3E%3C/svg%3E\")" }}
              >
                <option value="">Choose your role</option>
                {INDUSTRY_ORDER.map((ind) => (
                  <optgroup key={ind} label={INDUSTRY_LABELS[ind]}>
                    {rolesByIndustry.filter((s) => s.industry === ind).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onBuild}
              className="relative mb-3.5 block min-h-[230px] w-full rounded-[26px] border-2 border-[var(--color-brand)] bg-[var(--color-brand)] px-7 pb-8 pt-6 text-left text-white shadow-[0_22px_50px_rgba(25,52,160,0.16)] transition hover:-translate-y-0.5"
            >
              <span className="mb-2.5 inline-block rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em]">Most popular · full control</span>
              <span className="absolute right-6 top-5 font-mono text-xs">≈ 10 min</span>
              <span className="block max-w-[54%] font-body text-[28px] font-bold leading-[1.15] tracking-tight">Build my own report</span>
              <span className="mt-1.5 block max-w-[25ch] font-body text-[14.5px] leading-snug text-white/90">
                Explore the use-case map and choose what goes into your report
              </span>
              <span className="absolute bottom-[18px] right-[18px] block h-[120px] w-[42%] rounded-[14px] bg-white p-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.25)]">
                <Treemap variant="mini" role={role} height={108} />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowQuestions(true)}
              className="relative block w-full rounded-[26px] border-2 border-[var(--color-brand)] px-6 py-4 text-left text-[var(--color-brand)] transition hover:-translate-y-0.5 hover:bg-[#F1F3FB]"
            >
              <span className="absolute right-6 top-4 font-mono text-xs">≈ 1 min</span>
              <span className="block font-body text-[19px] font-bold">Get a recommended report</span>
              <span className="mt-1 block font-body text-[13.5px] text-[var(--color-ink)]/60">Answer 5 questions and get a report matched to your priorities</span>
            </button>
          </div>

          <ReportPreview role={role} />
        </div>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: window.innerHeight - 104, behavior: "smooth" })}
          aria-label="Scroll down"
          className="absolute bottom-3 left-1/2 -translate-x-1/2 animate-bounce rounded-full p-2 text-[var(--color-ink)]/35 transition hover:text-[var(--color-brand)]"
        >
          <ChevronDown size={26} />
        </button>
        </div>

        <div className="mt-4">
          <StatsGrid />
        </div>
      </motion.div>

      <LandingExtras />

      {showQuestions && <RecommendedReportModal initialRole={role} onClose={() => setShowQuestions(false)} />}
    </section>
  );
}
