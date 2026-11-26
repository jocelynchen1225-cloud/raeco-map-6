import stakeholders from "../../data/stakeholders.json";
import phases from "../../data/phases.json";
import { INDUSTRY_LABELS } from "../../lib/taskVisuals";

const stakeholderLabel = Object.fromEntries(stakeholders.map((s) => [s.id, s.label]));
const phaseLabel = Object.fromEntries(phases.map((p) => [p.id, p.label]));

export function savedToolRecords(savedToolIds, tools) {
  const ids = savedToolIds ?? new Set();
  return tools.filter((tool) => ids.has(tool.id));
}

export function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// HTML for the "AI Tools" section at the end of the combined report (see exportSavedReport in TaskDetailOverlay.jsx).
export function toolCardsHtml(toolRecords) {
  return toolRecords
    .map((tool, index) => {
      const industries = (tool.industries ?? []).map((id) => INDUSTRY_LABELS[id] ?? id);
      const phaseLabels = (tool.phases ?? []).map((id) => phaseLabel[id] ?? id);
      const stakeholderLabels = (tool.stakeholders ?? []).map((id) => stakeholderLabel[id] ?? id);
      return `
        <article class="tool">
          <div class="scenario-index">Tool ${index + 1}</div>
          <h2>${escapeHtml(tool.name)}</h2>
          <div class="meta">${escapeHtml(industries.join(" · "))}${tool.solutionTypes?.length ? ` · ${escapeHtml(tool.solutionTypes.join(", "))}` : ""}</div>
          <div class="tags">${(tool.painPoints ?? []).map((p) => `<span style="background:#eef2ff;border-color:#c7d2fe;color:#2742a6;">${escapeHtml(p)}</span>`).join("")}</div>
          <p>${escapeHtml(tool.headline || "")}</p>
          <dl>
            <dt>Deployment</dt>
            <dd>${escapeHtml(tool.deploymentModels?.join(" | ") || "To be reviewed")}</dd>
            <dt>AI Techniques</dt>
            <dd>${escapeHtml(tool.aiTechniques?.join(" | ") || "To be reviewed")}</dd>
            <dt>Used in phases</dt>
            <dd>${escapeHtml(phaseLabels.join(" | ") || "—")}</dd>
            <dt>Stakeholders</dt>
            <dd>${escapeHtml(stakeholderLabels.join(" | ") || "—")}</dd>
            ${tool.website ? `<dt>Website</dt><dd><span class="path-chip">${escapeHtml(tool.website)}</span></dd>` : ""}
          </dl>
        </article>`;
    })
    .join("");
}
