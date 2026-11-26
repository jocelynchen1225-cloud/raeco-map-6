import stakeholders from "../data/stakeholders.json";
import { INDUSTRY_ORDER, getIndustryColor } from "../lib/taskVisuals";

export const rolesByIndustry = [...stakeholders].sort(
  (a, b) => INDUSTRY_ORDER.indexOf(a.industry) - INDUSTRY_ORDER.indexOf(b.industry),
);

// Stakeholder list used as the page filter: one pill per role, coloured by RAECO industry.
export default function RoleFilter({ value, onChange, className = "" }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`} role="group" aria-label="Filter by role">
      <button
        type="button"
        onClick={() => onChange(null)}
        aria-pressed={!value}
        className={`rounded-full border px-4 py-1.5 font-body text-[13px] font-semibold transition ${
          !value
            ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
            : "border-[var(--color-hairline)] bg-white text-[var(--color-ink)] hover:border-[var(--color-brand)]"
        }`}
      >
        All roles
      </button>
      {rolesByIndustry.map((s, i) => {
        const active = value === s.id;
        const startsGroup = i > 0 && rolesByIndustry[i - 1].industry !== s.industry;
        return (
          <span key={s.id} className={`inline-flex ${startsGroup ? "ml-2" : ""}`}>
            <button
              type="button"
              onClick={() => onChange(active ? null : s.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-body text-[13px] font-medium transition ${
                active
                  ? "border-[var(--color-brand)] bg-[var(--color-brand)] text-white"
                  : "border-[var(--color-hairline)] bg-white text-[var(--color-ink)] hover:border-[var(--color-brand)]"
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: getIndustryColor(s.industry) }} />
              {s.label}
            </button>
          </span>
        );
      })}
    </div>
  );
}
