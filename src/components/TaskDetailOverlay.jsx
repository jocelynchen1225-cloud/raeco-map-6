import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, Plus } from "lucide-react";
import stakeholders from "../data/stakeholders.json";
import aalScenarioInsights from "../data/aalScenarioInsights.json";
import toolDirectory from "../data/toolDirectory.json";
import aalLogoDataUrl from "../../public/logo.png?inline";
import { sortedPhases, filterTaskForStakeholder, getIndustryColor } from "../lib/taskVisuals";
import BackButton from "./BackButton";
import MyReport from "./MyReport";
import { toolCardsHtml } from "./tools/toolReport";

const stakeholderById = Object.fromEntries(stakeholders.map((s) => [s.id, s]));
const toolDirectoryById = Object.fromEntries((toolDirectory.tools ?? []).map((tool) => [tool.id, tool]));
const toolDirectoryByName = Object.fromEntries((toolDirectory.tools ?? []).map((tool) => [tool.name.toLowerCase(), tool]));

function getSuggestedTool(toolIdOrName) {
  const key = String(toolIdOrName ?? "");
  return toolDirectoryById[key] ?? toolDirectoryByName[key.toLowerCase()] ?? { id: key, name: key };
}

const defaultPainStyle = {
  bg: "rgba(241,245,249,.78)",
  border: "rgba(203,213,225,.78)",
  text: "#475569",
  accent: "#94A3B8",
};

const painStyles = {
  "Manual & Repetitive Work": {
    bg: "#dbeafe",
    border: "#93c5fd",
    text: "#315783",
    accent: "#6b8fd6",
  },
  "Workforce & Skills Gap": {
    bg: "#e0e7ff",
    border: "#a5b4fc",
    text: "#3f4b83",
    accent: "#7c8ce3",
  },
  "Productivity Tracking Gaps": {
    bg: "#e2e8f0",
    border: "#cbd5e1",
    text: "#475569",
    accent: "#94a3b8",
  },
  "Data Fragmentation": {
    bg: "#eef8ee",
    border: "#c4dec9",
    text: "#4f7259",
    accent: "#86b892",
  },
  "Document Management": {
    bg: "#e2f3e6",
    border: "#b7d8bf",
    text: "#496b53",
    accent: "#72ad80",
  },
  "Knowledge Fragmentation": {
    bg: "#f5f8e8",
    border: "#d7e4b8",
    text: "#667646",
    accent: "#a9bc73",
  },
  "Knowledge Fragmentation": {
    bg: "#f5f8e8",
    border: "#d7e4b8",
    text: "#667646",
    accent: "#a9bc73",
  },
  "Data and Integration Challenge": {
    bg: "#eaf5f0",
    border: "#bfd9cc",
    text: "#537263",
    accent: "#78a98f",
  },
  "Decision Support Deficit": {
    bg: "#fef3c7",
    border: "#fcd34d",
    text: "#805d28",
    accent: "#d39a48",
  },
  "Cost & Schedule Uncertainty": {
    bg: "#ffedd5",
    border: "#fdba74",
    text: "#84502f",
    accent: "#dc8a4a",
  },
  "ROI and Cost Uncertainty": {
    bg: "#fee2c5",
    border: "#f6a95f",
    text: "#7a4c32",
    accent: "#c98140",
  },
  "Procurement Inefficiency": {
    bg: "#fff7ed",
    border: "#fed7aa",
    text: "#8a5a36",
    accent: "#df9f60",
  },
  "Design Error & Coordination Gaps": {
    bg: "#ede9fe",
    border: "#c4b5fd",
    text: "#60458b",
    accent: "#9877d9",
  },
  "Safety & Risk Management": {
    bg: "#fce7f3",
    border: "#f9a8d4",
    text: "#83445f",
    accent: "#c87991",
  },
  "Compliance & Regulatory Burden": {
    bg: "#fee2e2",
    border: "#fca5a5",
    text: "#8a3b3b",
    accent: "#d86b6b",
  },
  "AI Hallucinations": {
    bg: "#f5f3ff",
    border: "#ddd6fe",
    text: "#6a5585",
    accent: "#a994d6",
  },
  "Internal Alignment Needed": {
    bg: "#fdf2f8",
    border: "#fbcfe8",
    text: "#7b5066",
    accent: "#d58aa9",
  },
};

export function painStyle(label = "") {
  return painStyles[label] ?? defaultPainStyle;
}

function initials(name = "AI") {
  const words = name.replace(/[^a-zA-Z0-9 ]/g, " ").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "AI";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function scenarioWeight(s) {
  return (s.description?.length ?? 0) + (s.aiValue?.length ?? 0) + (s.aiTools?.length ?? 0) * 80 + (s.painPoints?.length ?? 0) * 45;
}

function distributeScenarios(scenarios, columnCount = 3) {
  const columns = Array.from({ length: columnCount }, () => ({ weight: 0, items: [] }));
  scenarios.forEach((scenario, index) => {
    const target = columns.reduce((best, col) => (col.weight < best.weight ? col : best), columns[0]);
    target.items.push({ scenario, index });
    target.weight += scenarioWeight(scenario);
  });
  return columns.map((col) => col.items);
}

function getStakeholderLabel(id, fallback) {
  return stakeholderById[id]?.label ?? fallback ?? id;
}

function getAalInsight(scenario) {
  return scenario?.id ? aalScenarioInsights[scenario.id] : null;
}

function savedScenarioRecords(savedScenarioIds) {
  const ids = savedScenarioIds ?? new Set();
  return sortedPhases.flatMap((phase) =>
    phase.tasks.flatMap((task) =>
      (task.scenarios ?? [])
        .filter((scenario) => ids.has(scenario.id))
        .map((scenario) => ({ phase, task, scenario }))
    )
  );
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function reportPainTag(point) {
  const style = painStyle(point);
  return `<span style="background:${style.bg};border-color:${style.border};color:${style.text};">${escapeHtml(point)}</span>`;
}

export function exportSavedReport(records, contact = {}, toolRecords = []) {
  const rows = records
    .map(({ phase, task, scenario }, index) => {
      const painPoints = scenario.painPoints?.length ? scenario.painPoints : scenario.painPoint ? [scenario.painPoint] : [];
      const solutions = scenario.aiTools?.length ? scenario.aiTools : scenario.solutions ?? [];
      const aalInsight = getAalInsight(scenario);
      return `
        <article class="scenario">
          <div class="scenario-index">Use Case ${index + 1}</div>
          <h2>${escapeHtml(scenario.label || scenario.name)}</h2>
          <div class="meta">${escapeHtml(phase.fullLabel ?? `${phase.order}. ${phase.label}`)} · ${escapeHtml(task.label)}</div>
          <div class="tags">${painPoints.map((point) => reportPainTag(point)).join("")}</div>
          <p>${escapeHtml(scenario.description)}</p>
          <dl>
            <dt>Stakeholders</dt>
            <dd>${escapeHtml((scenario.stakeholderLabels?.length ? scenario.stakeholderLabels : scenario.stakeholders?.map((id) => getStakeholderLabel(id))).join(" | "))}</dd>
            <dt>AI Solutions</dt>
            <dd>${escapeHtml(solutions.join(" | ") || "To be reviewed")}</dd>
            <dt>AI Techniques</dt>
            <dd>${escapeHtml((scenario.aiTechniques ?? []).join(" | ") || "To be reviewed")}</dd>
            <dt>AI Value</dt>
            <dd>${escapeHtml(scenario.aiValue || scenario.howAiSolves || "To be reviewed")}</dd>
            ${
              aalInsight?.evaluation
                ? `<dt>AAL Evaluation</dt><dd>${escapeHtml(aalInsight.evaluation)}</dd>`
                : ""
            }
            ${
              aalInsight?.recommendedPath
                ? `<dt>Recommended Path</dt><dd><span class="path-chip">${escapeHtml(aalInsight.recommendedPath)}</span></dd>`
                : ""
            }
            ${
              aalInsight?.aalRole
                ? `<dt>AAL Role</dt><dd>${escapeHtml(aalInsight.aalRole)}</dd>`
                : ""
            }
            ${
              aalInsight?.suggestedSolutionDirection
                ? `<dt>Solution Direction</dt><dd>${escapeHtml(aalInsight.suggestedSolutionDirection)}</dd>`
                : ""
            }
            ${
              aalInsight?.solution
                ? `<dt>AAL Consultancy Solution</dt><dd><strong>${escapeHtml(aalInsight.solution.name)}</strong><br />${escapeHtml(aalInsight.solution.summary)}<br /><span class="solution-status">${escapeHtml(aalInsight.solution.status)}</span></dd>`
                : ""
            }
          </dl>
        </article>
      `;
    })
    .join("");

  const preparedName = [contact.firstName, contact.surname].filter(Boolean).join(" ");
  const preparedLines = [
    preparedName && `<b>Prepared for:</b> ${escapeHtml(preparedName)}`,
    contact.company && `<b>Company:</b> ${escapeHtml(contact.company)}`,
    contact.position && `<b>Position:</b> ${escapeHtml(contact.position)}`,
    `<b>Generated:</b> ${new Date().toLocaleDateString()}`,
  ].filter(Boolean);

  const reportHtml = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>AAL Innovation · My AI Implementation Report</title>
        <style>
          @page { size: A4; margin: 16mm; }
          body { margin: 0; font-family: Inter, Arial, sans-serif; color: #101828; background: #eef3f8; font-size: 13px; }
          .page { max-width: 820px; margin: 22px auto; background: rgba(255,255,255,.94); border: 1px solid #fff; border-radius: 22px; padding: 28px; box-shadow: 0 20px 58px rgba(43,58,90,.13); }
          .header { display: flex; align-items: center; justify-content: space-between; gap: 22px; border-bottom: 1px solid #e2e8f0; padding-bottom: 18px; }
          .logo { width: 58px; height: 58px; border-radius: 13px; display: block; object-fit: cover; box-shadow: 0 12px 26px rgba(25,52,160,.16); }
          h1 { margin: 0; color: #1934a0; font-size: 26px; line-height: 1.12; }
          .subtitle { margin-top: 8px; color: #667085; font-size: 12px; line-height: 1.55; }
          .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 18px 0; }
          .summary div { border: 1px solid #dbe3ef; background: #f8fafc; border-radius: 13px; padding: 11px 12px; font-size: 12px; font-weight: 800; color: #1934a0; }
          .tool { break-inside: avoid; page-break-inside: avoid; border: 1px solid #dbe3ef; background: #fff; border-radius: 18px; padding: 18px; margin-top: 14px; }
          .section-title { margin: 30px 0 4px; color: #1934a0; font-size: 20px; border-top: 2px solid #1934a0; padding-top: 14px; }
          .scenario { break-inside: avoid; page-break-inside: avoid; border: 1px solid #dbe3ef; background: #fff; border-radius: 18px; padding: 18px; margin-top: 14px; }
          .scenario-index { color: #667085; text-transform: uppercase; letter-spacing: .16em; font-size: 10px; font-weight: 900; }
          h2 { margin: 8px 0 6px; font-size: 19px; line-height: 1.24; }
          .meta { color: #667085; font-size: 11px; font-weight: 700; }
          .tags { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0; }
          .tags span { border-radius: 999px; border: 1px solid; padding: 4px 8px; font-size: 10px; font-weight: 800; }
          p { color: #344054; line-height: 1.55; margin: 10px 0; }
          dl { display: grid; grid-template-columns: 118px 1fr; gap: 8px 13px; margin-top: 14px; }
          dt { color: #667085; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: .1em; }
          dd { margin: 0; color: #101828; font-size: 12px; font-weight: 700; line-height: 1.42; }
          .path-chip { display: inline-block; border-radius: 999px; background: #eef2ff; border: 1px solid #c7d2fe; color: #2742a6; padding: 4px 8px; font-size: 10px; font-weight: 900; }
          .solution-status { display: inline-block; margin-top: 6px; border-radius: 999px; background: #eff6ff; border: 1px solid #bfdbfe; color: #315783; padding: 3px 7px; font-size: 10px; font-weight: 900; }
          .prepared-for { margin-top: 12px; font-size: 12px; line-height: 1.7; color: #475569; }
          .prepared-for b { color: #101828; }
          .actions { position: sticky; bottom: 18px; margin-top: 22px; display: flex; justify-content: flex-end; pointer-events: none; }
          button { pointer-events: auto; border: 0; border-radius: 999px; background: #1934a0; color: #fff; padding: 10px 15px; font-size: 11px; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; box-shadow: 0 12px 28px rgba(25,52,160,.18); }
          @media print { body { background: #fff; font-size: 11px; } .page { box-shadow: none; margin: 0; max-width: none; border: 0; border-radius: 0; padding: 0; } .scenario, .tool { padding: 14px; margin-top: 10px; } .actions { display: none; } }
        </style>
        <script>
          function printReport() {
            requestAnimationFrame(function () {
              window.focus();
              window.print();
            });
          }
        </script>
      </head>
      <body>
        <main class="page">
          <header class="header">
            <div>
              <h1>My AI Implementation Report</h1>
              <div class="subtitle">AAL Innovation · RAECO AI Map<br />Built from the use cases and AI tools you added.</div>
              <div class="prepared-for">${preparedLines.map((line) => `<div>${line}</div>`).join("")}</div>
            </div>
            <img class="logo" src="${aalLogoDataUrl}" alt="AAL Innovation" />
          </header>
          <section class="summary">
            <div>${records.length === 1 ? "1 use case" : `${records.length} use cases`}</div>
            <div>${new Set(records.map((record) => record.task.id)).size === 1 ? "1 task" : `${new Set(records.map((record) => record.task.id)).size} tasks`}</div>
            <div>${toolRecords.length} AI tools</div>
          </section>
          ${rows || "<p>No use cases added yet.</p>"}
          ${toolRecords.length ? `<h3 class="section-title">AI Tools</h3>${toolCardsHtml(toolRecords)}` : ""}
          <div class="actions"><button type="button" onclick="printReport()">Print / Save PDF</button></div>
        </main>
      </body>
    </html>
  `;
  const reportBlob = new Blob([reportHtml], { type: "text/html;charset=utf-8" });
  const reportUrl = URL.createObjectURL(reportBlob);
  const reportWindow = window.open(reportUrl, "_blank");

  if (!reportWindow) {
    const link = document.createElement("a");
    link.href = reportUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

function ScenarioCard({ scenario, index, isSaved, onToggleSavedScenario }) {
  const painPoints = scenario.painPoints?.length ? scenario.painPoints : scenario.painPoint ? [scenario.painPoint] : [];
  const primary = painStyle(painPoints[0] || scenario.label);
  const tools = (scenario.aiTools?.length ? scenario.aiTools : scenario.solutions ?? []).map(getSuggestedTool);
  const stakeholderLabels = scenario.stakeholders?.length
    ? scenario.stakeholders.map((id, i) => ({
        id,
        label: getStakeholderLabel(id, scenario.stakeholderLabels?.[i]),
        industry: stakeholderById[id]?.industry,
      }))
    : scenario.stakeholderLabels ?? [];

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, delay: Math.min(index * 0.045, 0.35) }}
      className="relative rounded-[28px] border border-white/80 bg-white/78 p-7 text-left shadow-[0_26px_70px_rgba(48,58,86,0.15)] backdrop-blur-2xl"
      style={{
        boxShadow:
          "inset 10px 12px 24px rgba(255,255,255,.86), inset -10px -12px 22px rgba(148,163,184,.08), 0 26px 70px rgba(48,58,86,.15)",
      }}
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="h-[3px] w-7 rounded-full" style={{ background: primary.accent }} />
        <p className="font-body text-[12px] font-extrabold uppercase tracking-[0.24em] text-slate-500">
          Use Case {index + 1}
        </p>
      </div>

      <h2 className="font-body text-[22px] font-extrabold leading-tight text-slate-950">
        {scenario.label || scenario.name}
      </h2>

      {painPoints.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {painPoints.map((point) => {
            const style = painStyle(point);
            return (
              <span
                key={point}
                className="rounded-full border px-3 py-1 font-body text-[12px] font-bold"
                style={{ background: style.bg, borderColor: style.border, color: style.text }}
              >
                {point}
              </span>
            );
          })}
        </div>
      )}

      {scenario.description && (
        <p className="mt-5 font-body text-[15px] font-medium leading-7 text-slate-700">
          {scenario.description}
        </p>
      )}

      {stakeholderLabels.length > 0 && (
        <section className="mt-6">
          <p className="font-body text-[12px] font-extrabold uppercase tracking-[0.28em] text-slate-950">Stakeholders</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {stakeholderLabels.map((stakeholder) => {
              const label = typeof stakeholder === "string" ? stakeholder : stakeholder.label;
              const color = getIndustryColor(typeof stakeholder === "string" ? null : stakeholder.industry);
              return (
                <span
                  key={label}
                  className="inline-flex flex-col gap-1 font-body text-[13px] font-extrabold leading-tight text-slate-700"
                >
                  {label}
                  <span
                    className="block h-[4px] w-full rounded-full"
                    style={{ background: color }}
                    aria-hidden="true"
                  />
                </span>
              );
            })}
          </div>
        </section>
      )}

      {tools.length > 0 && (
        <section className="mt-6">
          <p className="font-body text-[12px] font-extrabold uppercase tracking-[0.28em] text-slate-950">Suggested Tools</p>
          <div className="mt-3 space-y-2">
            {tools.map((tool) => (
              <div
                key={tool.id ?? tool.name}
                className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/55 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,.9)]"
              >
                {tool.logo ? (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-slate-200/80">
                    <img src={tool.logo} alt={tool.name} className="max-h-7 max-w-7 object-contain" draggable="false" />
                  </span>
                ) : (
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-body text-[12px] font-extrabold text-white"
                    style={{ background: primary.accent }}
                  >
                    {initials(tool.name)}
                  </span>
                )}
                <span className="font-body text-[14px] font-extrabold text-slate-900">{tool.name}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-7 flex justify-end">
        <button
          type="button"
          onClick={() => onToggleSavedScenario?.(scenario.id)}
          aria-pressed={isSaved}
          className={`group inline-flex items-center gap-2 rounded-full border px-5 py-2.5 font-body text-[12px] font-extrabold uppercase tracking-[0.18em] transition hover:-translate-y-0.5 ${
            isSaved
              ? "border-[var(--color-brand)] bg-white text-[var(--color-brand)] shadow-[0_10px_26px_rgba(25,52,160,0.14)]"
              : "border-white/80 bg-[var(--color-brand)] text-white shadow-[0_14px_32px_rgba(25,52,160,0.24)] hover:bg-slate-950"
          }`}
        >
          {isSaved ? <Check size={15} strokeWidth={3} /> : <Plus size={15} strokeWidth={3} />}
          {isSaved ? "Added to my report" : "Add to my report"}
        </button>
      </div>
    </motion.article>
  );
}

function useResponsiveColumnCount() {
  const [count, setCount] = useState(1);

  useEffect(() => {
    const update = () => {
      if (window.innerWidth >= 1280) setCount(3);
      else if (window.innerWidth >= 1024) setCount(2);
      else setCount(1);
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return count;
}

function MasonryUseCases({ scenarios, savedScenarioIds, onToggleSavedScenario }) {
  const columnCount = useResponsiveColumnCount();
  const measureRefs = useRef([]);
  const [columns, setColumns] = useState(() => [scenarios.map((scenario, index) => ({ scenario, index }))]);

  useLayoutEffect(() => {
    const heights = measureRefs.current.map((node) => node?.getBoundingClientRect().height ?? 0);
    const nextColumns = Array.from({ length: columnCount }, () => []);
    const columnHeights = Array.from({ length: columnCount }, () => 0);

    scenarios.forEach((scenario, index) => {
      const target = columnHeights.indexOf(Math.min(...columnHeights));
      nextColumns[target].push({ scenario, index });
      columnHeights[target] += (heights[index] || 360) + 32;
    });

    setColumns(nextColumns);
  }, [scenarios, columnCount]);

  return (
    <>
      <div className="pointer-events-none fixed -left-[9999px] top-0 w-[31vw] opacity-0" aria-hidden="true">
        {scenarios.map((scenario, index) => (
          <div
            key={scenario.id}
            ref={(node) => {
              measureRefs.current[index] = node;
            }}
            className="mb-8"
          >
            <ScenarioCard
              scenario={scenario}
              index={index}
              isSaved={savedScenarioIds?.has(scenario.id)}
              onToggleSavedScenario={onToggleSavedScenario}
            />
          </div>
        ))}
      </div>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-2 xl:grid-cols-3">
        {columns.map((column, columnIndex) => (
          <div key={columnIndex} className="flex min-w-0 flex-col gap-8">
            {column.map(({ scenario, index }) => (
              <ScenarioCard
                key={scenario.id}
                scenario={scenario}
                index={index}
                isSaved={savedScenarioIds?.has(scenario.id)}
                onToggleSavedScenario={onToggleSavedScenario}
                />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

export default function TaskDetailOverlay({
  phase,
  task,
  selectedStakeholderId,
  savedScenarioIds,
  onToggleSavedScenario,
  onBack,
  onPreviousTask,
  onNextTask,
  hasPreviousTask = false,
  hasNextTask = false,
  report,
}) {
  const visibleTask = filterTaskForStakeholder(task, selectedStakeholderId);
  const scenarios = visibleTask?.scenarios ?? [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      className="relative min-h-[calc(100vh-100px)] overflow-y-auto overflow-x-hidden bg-[var(--color-paper)]"
    >
      <div className="relative z-10 px-6 pb-16 pt-9 md:px-10">
        <div className="flex items-start gap-5">
          <BackButton onClick={onBack} label="Back" />

          <div className="min-w-0 max-w-[980px] flex-[1_1_auto] rounded-[26px] border border-white/85 bg-white/72 px-7 py-5 shadow-[0_18px_60px_rgba(48,58,86,.13)] backdrop-blur-2xl">
            <p className="font-body text-[14px] font-extrabold text-[var(--color-brand)]">
              {phase ? `Phase ${phase.order} · ${phase.label}` : "Phase"}
            </p>
            <h1 className="mt-1 font-body text-[28px] font-extrabold leading-tight text-slate-950">
              {visibleTask?.label ?? "Task Preview"}
            </h1>
          </div>

          <MyReport report={report} className="shrink-0" buttonClassName="h-16 rounded-2xl border border-white/85 bg-white/76 px-5 text-[14px] shadow-[0_18px_50px_rgba(48,58,86,.13)] backdrop-blur-2xl" />
        </div>

        {scenarios.length === 0 ? (
          <div className="mt-10 rounded-[28px] border border-dashed border-slate-300 bg-white/68 p-10 text-center shadow-[0_22px_60px_rgba(48,58,86,.12)] backdrop-blur-2xl">
            <p className="font-body text-lg font-extrabold text-slate-800">No use case content yet for this task</p>
            <p className="mt-2 font-body text-sm font-medium text-slate-500">
              This task exists in the real phase/task dataset, but the current AI solution dataset has no matched use case rows for it yet.
            </p>
          </div>
        ) : (
          <MasonryUseCases
            scenarios={scenarios}
            savedScenarioIds={savedScenarioIds}
            onToggleSavedScenario={onToggleSavedScenario}
          />
        )}

        <div className="mt-10 flex justify-end gap-3">
          <button
            type="button"
            onClick={onPreviousTask}
            disabled={!hasPreviousTask}
            className="inline-flex items-center gap-2 rounded-full border border-white/85 bg-white/78 px-5 py-3 font-body text-sm font-extrabold text-[var(--color-brand)] shadow-[0_18px_50px_rgba(48,58,86,.13)] backdrop-blur-2xl transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
          >
            <span className="text-lg leading-none">←</span>
            Previous Task
          </button>
          <button
            type="button"
            onClick={onNextTask}
            disabled={!hasNextTask}
            className="inline-flex items-center gap-2 rounded-full border border-white/85 bg-white/78 px-5 py-3 font-body text-sm font-extrabold text-[var(--color-brand)] shadow-[0_18px_50px_rgba(48,58,86,.13)] backdrop-blur-2xl transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
          >
            Next Task
            <span className="text-lg leading-none">→</span>
          </button>
        </div>
      </div>

    </motion.div>
  );
}
