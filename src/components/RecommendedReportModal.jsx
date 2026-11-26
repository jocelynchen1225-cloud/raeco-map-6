import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import stakeholders from "../data/stakeholders.json";
import LeadCaptureForm from "./LeadCaptureForm";
import { rolesByIndustry } from "./RoleFilter";
import { sortedPhases } from "../lib/taskVisuals";
import { exportSavedReport } from "./TaskDetailOverlay";

const allScenarios = sortedPhases.flatMap((phase) =>
  phase.tasks.flatMap((task) => (task.scenarios ?? []).map((scenario) => ({ phase, task, scenario }))),
);
const unique = (xs) => [...new Set(xs)];
const PAINS = Object.entries(
  allScenarios.reduce((acc, { scenario }) => {
    (scenario.painPoints ?? []).forEach((p) => (acc[p] = (acc[p] ?? 0) + 1));
    return acc;
  }, {}),
)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 8)
  .map(([p]) => p);
const DEPLOY = unique(allScenarios.flatMap(({ scenario }) => scenario.deploymentModels ?? []));
const TYPES = unique(allScenarios.flatMap(({ scenario }) => scenario.solutionTypes ?? []));
const REPORT_SIZE = 12;

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-4 py-2 font-body text-[13px] font-semibold transition ${
        active ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white" : "border-slate-200 bg-white text-slate-700 hover:border-[var(--color-brand)]"
      }`}
    >
      {children}
    </button>
  );
}

// "Get a recommended report": five short questions → the best-matching use cases from the real dataset → lead form → report.
export default function RecommendedReportModal({ initialRole, onClose }) {
  const [step, setStep] = useState(0);
  const [role, setRole] = useState(initialRole || "");
  const [phaseIds, setPhaseIds] = useState([]);
  const [pains, setPains] = useState([]);
  const [deploy, setDeploy] = useState("");
  const [type, setType] = useState("");

  const toggle = (setter, v) => setter((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));

  const picks = useMemo(() => {
    const scored = allScenarios
      .filter(({ scenario }) => !role || scenario.stakeholders?.includes(role))
      .map((rec) => {
        const { phase, scenario } = rec;
        let score = phaseIds.length ? (phaseIds.includes(phase.id) ? 4 : 0) : 1;
        score += (scenario.painPoints ?? []).filter((p) => pains.includes(p)).length * 2;
        if (deploy && scenario.deploymentModels?.includes(deploy)) score += 1;
        if (type && scenario.solutionTypes?.includes(type)) score += 1;
        return { ...rec, score };
      })
      .sort((a, b) => b.score - a.score);
    const top = scored.filter((r) => r.score > 0).slice(0, REPORT_SIZE);
    return (top.length ? top : scored.slice(0, REPORT_SIZE)).sort(
      (a, b) => a.phase.order - b.phase.order,
    );
  }, [role, phaseIds, pains, deploy, type]);

  const questions = [
    {
      q: "Which role are you?",
      body: (
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="h-12 w-full rounded-2xl border border-slate-200 bg-white px-4 font-body text-sm font-semibold text-slate-900 outline-none focus:border-[var(--color-brand)]"
        >
          <option value="">Any role</option>
          {rolesByIndustry.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      ),
    },
    {
      q: "Which phases matter most right now?",
      hint: "Pick as many as you like.",
      body: sortedPhases.map((p) => (
        <Chip key={p.id} active={phaseIds.includes(p.id)} onClick={() => toggle(setPhaseIds, p.id)}>
          {p.order}. {p.shortName}
        </Chip>
      )),
    },
    {
      q: "What slows your team down?",
      hint: "Pick as many as you like.",
      body: PAINS.map((p) => (
        <Chip key={p} active={pains.includes(p)} onClick={() => toggle(setPains, p)}>
          {p}
        </Chip>
      )),
    },
    {
      q: "How would you like to deploy it?",
      body: ["", ...DEPLOY].map((d) => (
        <Chip key={d || "any"} active={deploy === d} onClick={() => setDeploy(d)}>
          {d || "No preference"}
        </Chip>
      )),
    },
    {
      q: "What kind of solution fits you best?",
      body: ["", ...TYPES].map((t) => (
        <Chip key={t || "any"} active={type === t} onClick={() => setType(t)}>
          {t || "No preference"}
        </Chip>
      )),
    },
  ];
  const last = step === questions.length;
  const current = questions[step];
  const roleLabel = stakeholders.find((s) => s.id === role)?.label;

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-[rgba(20,24,38,0.45)] p-6 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative w-full max-w-[560px] rounded-3xl bg-white p-9 shadow-[0_30px_80px_rgba(25,52,160,0.35)]"
      >
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-5 top-5 text-slate-400 hover:text-slate-700">
          <X size={18} />
        </button>
        {!last ? (
          <>
            <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
              Question {step + 1} of {questions.length}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-[var(--color-brand)] transition-all" style={{ width: `${((step + 1) / questions.length) * 100}%` }} />
            </div>
            <h2 className="mt-6 font-body text-2xl font-extrabold leading-tight text-slate-950">{current.q}</h2>
            {current.hint && <p className="mt-1 font-body text-sm text-slate-500">{current.hint}</p>}
            <div className={`mt-5 ${step === 0 ? "" : "flex flex-wrap gap-2"}`}>{current.body}</div>
            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                className="font-body text-sm font-bold text-slate-500 disabled:opacity-0"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="rounded-full bg-[var(--color-brand)] px-7 py-3 font-body text-sm font-extrabold text-white shadow-[0_14px_30px_rgba(25,52,160,0.22)] transition hover:-translate-y-0.5"
              >
                {step === questions.length - 1 ? "See my report" : "Next →"}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-slate-400">Your recommended report</p>
            <h2 className="mt-2 font-body text-2xl font-extrabold leading-tight text-slate-950">
              {picks.length} use cases picked{roleLabel ? ` for ${roleLabel}` : ""}
            </h2>
            <p className="mt-1 mb-6 font-body text-sm text-slate-500">Add your details to download the report.</p>
            <LeadCaptureForm
              title=""
              submitLabel="Download my report"
              onSubmit={(contact) => {
                console.info("Recommended report requested by:", contact);
                exportSavedReport(picks, contact);
                onClose();
              }}
            />
          </>
        )}
      </motion.div>
    </div>
  );
}
