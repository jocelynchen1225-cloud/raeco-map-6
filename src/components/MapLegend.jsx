import { INDUSTRY_ORDER, INDUSTRY_LABELS, getIndustryColor } from "../lib/taskVisuals";

export default function MapLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-body text-xs text-[var(--color-ink)]/60">
      {INDUSTRY_ORDER.map((id) => (
        <span key={id} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: getIndustryColor(id) }} />
          {INDUSTRY_LABELS[id]}
        </span>
      ))}
      <span className="text-[var(--color-ink)]/45">Tile tint = who leads the task · block size and bars = number of use cases · hover a task for roles and use cases</span>
    </div>
  );
}
