import { useEffect, useMemo, useRef, useState } from "react";
import stakeholders from "../data/stakeholders.json";
import { sortedPhases, getTaskVisual, getIndustryColor, filterTaskForStakeholder } from "../lib/taskVisuals";
import { layoutTree, fitLabel, resetMeasure } from "../lib/treemap";

const stakeholderById = Object.fromEntries(stakeholders.map((s) => [s.id, s]));
const HEAD = 36;
const lvl = (n) => (n <= 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 6 ? 3 : 4);

// Build the visible tree for a given role straight from phases.json:
// a task is shown when the role is involved in it; its area is the number of that role's use cases.
export function buildTree(role) {
  return sortedPhases
    .map((phase) => {
      const tasks = (phase.tasks ?? [])
        .filter((t) => !role || t.stakeholders?.includes(role))
        .map((t) => {
          const visible = filterTaskForStakeholder(t, role);
          const count = visible.scenarios?.length ?? 0;
          // flatter than linear so even 1-use-case tasks get a block big enough to carry a label
          return { id: t.id, task: t, count, weight: count + 4 };
        });
      return { id: phase.id, phase, tasks };
    })
    .filter((p) => p.tasks.length > 0);
}

export function treeStats(role) {
  const tree = buildTree(role);
  return {
    phases: tree.length,
    tasks: tree.reduce((a, p) => a + p.tasks.length, 0),
    useCases: tree.reduce((a, p) => a + p.tasks.reduce((b, t) => b + t.count, 0), 0),
  };
}

function useCaseNames(task, role) {
  return (filterTaskForStakeholder(task, role).scenarios ?? []).map((s) => s.name || s.label).filter(Boolean);
}

function useWidth(ref) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    setW(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

const MOVE = "left .62s cubic-bezier(.2,.7,.2,1), top .62s cubic-bezier(.2,.7,.2,1), width .62s cubic-bezier(.2,.7,.2,1), height .62s cubic-bezier(.2,.7,.2,1), opacity .38s ease, transform .38s ease";

/**
 * variant "full": phase header strips + readable task blocks, clickable.
 * variant "mini": thumbnail, no text, not interactive.
 * Filtering by role removes unrelated phases/tasks and re-packs the rest so they always fill the box.
 */
export default function Treemap({ role = null, focusPhaseId = null, onFocusPhase, onSelectTask, height = 560, variant = "full", className = "" }) {
  const boxRef = useRef(null);
  const width = useWidth(boxRef);
  const mini = variant === "mini";
  const last = useRef({});
  const [hover, setHover] = useState(null);
  const [, setFontsReady] = useState(0);
  useEffect(() => {
    document.fonts?.ready.then(() => {
      resetMeasure();
      setFontsReady(1);
    });
  }, []);

  const fullTree = useMemo(() => buildTree(role), [role]);
  const tree = useMemo(() => (focusPhaseId ? fullTree.filter((p) => p.id === focusPhaseId) : fullTree), [fullTree, focusPhaseId]);
  const lay = useMemo(
    () => (width ? layoutTree(tree, width, height, mini ? { gap: 4, head: 0, pad: 4 } : { gap: 10, head: HEAD, pad: 9 }) : { phases: {}, tasks: {} }),
    [tree, width, height, mini],
  );

  Object.assign(last.current, lay.phases, lay.tasks);
  const visibleTaskIds = new Set(tree.flatMap((p) => p.tasks.map((t) => t.id)));
  const visiblePhaseIds = new Set(tree.map((p) => p.id));
  const rectOf = (id) => lay.phases[id] ?? lay.tasks[id] ?? last.current[id] ?? { x: width / 2, y: height / 2, w: 0, h: 0 };

  let order = 0;
  return (
    <div ref={boxRef} className={`relative w-full ${className}`} style={{ height }}>
      {width > 0 &&
        sortedPhases.map((phase) => {
          const shown = visiblePhaseIds.has(phase.id);
          const pr = rectOf(phase.id);
          const node = fullTree.find((p) => p.id === phase.id);
          const taskCount = node?.tasks.length ?? 0;
          const focused = focusPhaseId === phase.id;
          return (
            <div key={phase.id}>
              <div
                className="absolute overflow-hidden"
                style={{
                  left: pr.x,
                  top: pr.y,
                  width: pr.w,
                  height: pr.h,
                  opacity: shown ? 1 : 0,
                  transform: shown ? "none" : "scale(.96)",
                  pointerEvents: "none",
                  transition: MOVE,
                  borderRadius: mini ? 8 : 20,
                  background: mini ? "#EEF1FB" : "rgba(255,255,255,.62)",
                  border: mini ? "none" : "1px solid #E1E6F3",
                }}
              />
              {!mini && (
                <button
                  type="button"
                  onClick={() => onFocusPhase?.(focused ? null : phase.id)}
                  disabled={!shown}
                  title={focused ? "Back to all phases" : `Zoom into ${phase.label}`}
                  className="group/h absolute flex items-center gap-2.5 overflow-hidden px-3.5 text-left font-body text-[var(--color-brand)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-brand)]"
                  style={{
                    left: pr.x,
                    top: pr.y,
                    width: pr.w,
                    height: HEAD,
                    opacity: shown ? 1 : 0,
                    pointerEvents: shown ? "auto" : "none",
                    transition: MOVE,
                    cursor: "pointer",
                    borderRadius: "20px 20px 0 0",
                  }}
                >
                  <span className="flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full bg-[#EDF0FB] text-[11px] font-semibold">
                    {phase.order}
                  </span>
                  <span className="truncate text-[13px] font-semibold group-hover/h:underline group-hover/h:underline-offset-[3px]">{pr.w > phase.label.length * 7.7 + 50 ? phase.label : phase.shortName}</span>
                  {pr.w > phase.label.length * 7.7 + 135 && (
                    <span className="ml-auto shrink-0 font-mono text-[11px] font-normal text-[#8D95B3]">
                      {taskCount} {taskCount === 1 ? "task" : "tasks"}
                    </span>
                  )}
                </button>
              )}
            </div>
          );
        })}

      {width > 0 &&
        sortedPhases.flatMap((phase) =>
          (phase.tasks ?? []).map((task) => {
            const shown = visibleTaskIds.has(task.id);
            const r = rectOf(task.id);
            const node = fullTree.find((p) => p.id === phase.id)?.tasks.find((t) => t.id === task.id);
            const count = node?.count ?? 0;
            const visual = getTaskVisual(task);
            const hasFooter = !mini && r.h >= 74 && r.w >= 96;
            const fit = mini ? null : fitLabel(task.label, r.w, r.h, hasFooter);
            const delay = shown ? (order++ % 60) * 6 : 0;
            const people = (task.stakeholders ?? []).map((id) => stakeholderById[id]).filter(Boolean);
            const showHover = (e) => {
              if (mini) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX ?? rect.right - 20;
              const y = e.clientY ?? rect.top + 20;
              setHover({ task, count, people, x, y });
            };
            return (
              <button
                key={task.id}
                type="button"
                disabled={mini || !shown}
                onClick={() => onSelectTask?.(task, phase)}
                onMouseEnter={showHover}
                onMouseMove={(e) => setHover((h) => (h ? { ...h, x: e.clientX, y: e.clientY } : h))}
                onMouseLeave={() => setHover(null)}
                onFocus={showHover}
                onBlur={() => setHover(null)}
                aria-label={`${task.label}, ${count} use case${count === 1 ? "" : "s"}`}
                lang="en"
                className="tm-task group absolute flex flex-col justify-between overflow-hidden text-left font-body outline-none"
                style={{
                  left: r.x,
                  top: r.y,
                  width: r.w,
                  height: r.h,
                  opacity: shown ? 1 : 0,
                  transform: shown ? "none" : "scale(.9)",
                  pointerEvents: mini || !shown ? "none" : "auto",
                  transition: `${MOVE}, background-color .15s, box-shadow .15s, border-color .15s`,
                  transitionDelay: `0s, 0s, 0s, 0s, ${delay}ms, 0s, 0s, 0s, 0s`,
                  borderRadius: mini ? 4 : 13,
                  padding: mini ? 0 : fit ? `${fit.padY}px ${fit.padX}px` : "8px",
                  gap: 6,
                  ...(mini
                    ? { background: `color-mix(in srgb, ${visual.color} 70%, white)` }
                    : {
                        background: `linear-gradient(150deg, color-mix(in srgb, ${visual.color} 20%, white), #fff 78%)`,
                        border: `1px solid color-mix(in srgb, ${visual.color} 30%, #E1E6F3)`,
                        boxShadow: "0 1px 2px rgba(25,52,160,.06)",
                      }),
                  cursor: mini ? "default" : "pointer",
                }}
              >
                {!mini && fit && (
                  <span
                    className="block text-[#151A33]"
                    style={{
                      fontSize: fit.fontSize,
                      fontWeight: 500,
                      lineHeight: 1.25,
                      letterSpacing: "-.005em",
                      ...(fit.mode === "v" ? { writingMode: "vertical-rl", maxHeight: "100%" } : {}),
                    }}
                  >
                    {fit.lines.map((ln, k) => (
                      <span key={k} className="block whitespace-nowrap">
                        {ln}
                      </span>
                    ))}
                  </span>
                )}
                {hasFooter && !fit?.noFooter && (
                  <span className="flex items-end gap-[7px]">
                    <span className="flex h-[13px] items-end gap-[2px]" aria-hidden="true">
                      {[4, 7, 10, 13].map((bh, k) => (
                        <i key={bh} className="block w-[3px] rounded-[1px]" style={{ height: bh, background: k < lvl(count) ? "#1934A0" : "#E1E6F3" }} />
                      ))}
                    </span>
                    <span className="font-mono text-[11px] leading-none text-[#5E6688]">{count}</span>
                  </span>
                )}
              </button>
            );
          }),
        )}
      {hover && !mini && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 w-[300px] max-w-[calc(100vw-24px)] rounded-2xl border border-[#E1E6F3] bg-white px-4 py-3.5 font-body text-[#151A33] shadow-[0_18px_48px_rgba(13,17,36,.22)]"
          style={{
            left: Math.max(12, hover.x + 316 > window.innerWidth ? hover.x - 316 : hover.x + 16),
            top: Math.max(12, Math.min(hover.y + 16, window.innerHeight - 220)),
          }}
        >
          <h4 className="text-[14px] font-semibold leading-snug">{hover.task.label}</h4>
          <div className="mb-2 mt-[3px] font-mono text-[11px] text-[#8D95B3]">
            {hover.count} use case{hover.count === 1 ? "" : "s"}
          </div>
          <div className="mb-2 flex flex-wrap gap-x-2.5 gap-y-1 text-[11.5px] text-[#5E6688]">
            {hover.people.map((p) => (
              <span key={p.id} className="inline-flex items-center gap-1.5" style={p.id === role ? { color: "#151A33", fontWeight: 600 } : undefined}>
                <i className="inline-block h-2 w-2 rounded-full" style={{ background: getIndustryColor(p.industry) }} />
                {p.label}
              </span>
            ))}
          </div>
          <ul className="m-0 flex list-none flex-col gap-[5px] border-t border-[#E1E6F3] p-0 pt-2 text-[12px] leading-snug">
            {useCaseNames(hover.task, role).slice(0, 3).map((n) => (
              <li key={n} className="relative pl-3 before:absolute before:left-0 before:top-[.55em] before:h-[5px] before:w-[5px] before:rounded-full before:bg-[#1934A0]">
                {n}
              </li>
            ))}
            {hover.count > 3 && <li className="text-[#8D95B3]">+ {hover.count - 3} more</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
