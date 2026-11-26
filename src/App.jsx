import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { APP_STATES, initialAppContext } from "./state/appStates";
import NavBar from "./components/NavBar";
import HeroState from "./components/HeroState";
import MetroMapState from "./components/MetroMapState";
import TaskDetailOverlay from "./components/TaskDetailOverlay";
import ChatBubbleWidget from "./components/ChatBubbleWidget";
import AIToolsPage from "./components/tools/AIToolsPage";
import { findPhase, findTask, filterPhasesForStakeholder, filterTaskForStakeholder, sortedPhases } from "./lib/taskVisuals";

// Chat bubble is intentionally withheld until the user has picked a task and
// landed on the scenario-card screen — it shouldn't compete for attention on
// the hero/stakeholder/map screens.
const STATES_WITH_CHAT = [APP_STATES.TASK_DETAIL_STATIC, APP_STATES.AI_TOOLS];
const SAVED_SCENARIOS_KEY = "raeco.savedScenarioIds";
const SAVED_TOOLS_KEY = "raeco.savedToolIds";

function loadSavedIds(key) {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(key) ?? "[]"));
  } catch {
    return new Set();
  }
}

export default function App() {
  const [ctx, setCtx] = useState(initialAppContext);
  const [focusPhaseId, setFocusPhaseId] = useState(null); // phase currently zoomed into on the treemap
  const [savedScenarioIds, setSavedScenarioIds] = useState(() => loadSavedIds(SAVED_SCENARIOS_KEY));
  const [savedToolIds, setSavedToolIds] = useState(() => loadSavedIds(SAVED_TOOLS_KEY));
  const [favoriteToast, setFavoriteToast] = useState(null);

  // Every screen transition starts scrolled to the top, regardless of where
  // the previous screen (or the metro map behind an overlay) was scrolled to.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [ctx.state]);

  const goTo = (state, patch = {}) => setCtx((prev) => ({ ...prev, ...patch, state }));
  const backToHero = () => {
    setFocusPhaseId(null);
    setCtx((prev) => ({
      ...prev,
      state: APP_STATES.HERO,
      selectedPhaseId: null,
      selectedTaskId: null,
      selectedScenarioId: null,
    }));
  };
  const setRole = (id) => setCtx((prev) => ({ ...prev, selectedStakeholderId: id }));
  const openTask = (task, phase) => goTo(APP_STATES.TASK_DETAIL_STATIC, { selectedPhaseId: phase.id, selectedTaskId: task.id });

  const activeTask =
    ctx.selectedPhaseId && ctx.selectedTaskId ? findTask(ctx.selectedPhaseId, ctx.selectedTaskId) : null;
  const activePhase = ctx.selectedPhaseId ? findPhase(ctx.selectedPhaseId) : null;
  const activeVisibleTask = filterTaskForStakeholder(activeTask, ctx.selectedStakeholderId);
  const taskUseCaseCount = activeVisibleTask?.scenarios?.length ?? 0;
  const taskHasVisibleUseCases = (task) =>
    (filterTaskForStakeholder(task, ctx.selectedStakeholderId)?.scenarios?.length ?? 0) > 0;
  const visibleTaskSequence = filterPhasesForStakeholder(sortedPhases, ctx.selectedStakeholderId).flatMap((phase) =>
    (phase.tasks ?? []).map((task) => ({ phase, task }))
  );
  const activeTaskIndex = visibleTaskSequence.findIndex(
    ({ phase, task }) => phase.id === ctx.selectedPhaseId && task.id === ctx.selectedTaskId
  );
  const previousTaskEntry =
    activeTaskIndex >= 0
      ? visibleTaskSequence
          .slice(0, activeTaskIndex)
          .reverse()
          .find(({ task }) => taskHasVisibleUseCases(task))
      : null;
  const nextTaskEntry =
    activeTaskIndex >= 0
      ? visibleTaskSequence.slice(activeTaskIndex + 1).find(({ task }) => taskHasVisibleUseCases(task))
      : null;
  const goToTaskEntry = (entry) => {
    if (!entry) return;
    setCtx((prev) => ({
      ...prev,
      state: APP_STATES.TASK_DETAIL_STATIC,
      selectedPhaseId: entry.phase.id,
      selectedTaskId: entry.task.id,
      selectedScenarioId: null,
    }));
    requestAnimationFrame(() => window.scrollTo({ top: 0, left: 0, behavior: "auto" }));
  };

  useEffect(() => {
    window.localStorage.setItem(SAVED_SCENARIOS_KEY, JSON.stringify([...savedScenarioIds]));
  }, [savedScenarioIds]);

  useEffect(() => {
    window.localStorage.setItem(SAVED_TOOLS_KEY, JSON.stringify([...savedToolIds]));
  }, [savedToolIds]);

  const toggleSavedScenario = (scenarioId) => {
    setSavedScenarioIds((prev) => {
      const next = new Set(prev);
      const willSave = !next.has(scenarioId);
      if (willSave) {
        next.add(scenarioId);
        setFavoriteToast("Added to your report.");
      } else {
        next.delete(scenarioId);
        setFavoriteToast("Removed from your report.");
      }
      window.clearTimeout(toggleSavedScenario.toastTimer);
      toggleSavedScenario.toastTimer = window.setTimeout(() => setFavoriteToast(null), 2400);
      return next;
    });
  };

  const toggleSavedTool = (toolId) => {
    setSavedToolIds((prev) => {
      const next = new Set(prev);
      const willSave = !next.has(toolId);
      if (willSave) {
        next.add(toolId);
        setFavoriteToast("Added to your tools report.");
      } else {
        next.delete(toolId);
        setFavoriteToast("Removed from your tools report.");
      }
      window.clearTimeout(toggleSavedTool.toastTimer);
      toggleSavedTool.toastTimer = window.setTimeout(() => setFavoriteToast(null), 2400);
      return next;
    });
  };

  const clearReport = () => {
    setSavedScenarioIds(new Set());
    setSavedToolIds(new Set());
    setFavoriteToast("Report cleared.");
    window.clearTimeout(toggleSavedScenario.toastTimer);
    toggleSavedScenario.toastTimer = window.setTimeout(() => setFavoriteToast(null), 2400);
  };
  const report = { savedScenarioIds, savedToolIds, toggleScenario: toggleSavedScenario, toggleTool: toggleSavedTool, clearAll: clearReport };

  return (
    <div className="min-h-screen bg-[var(--color-paper)]">
      <NavBar
        activeLink={
          ctx.state === APP_STATES.AI_TOOLS
            ? "AI Tools"
            : ctx.state === APP_STATES.METRO_MAP || ctx.state === APP_STATES.TASK_DETAIL_STATIC
              ? "Use Cases"
              : null
        }
        onHome={backToHero}
        onNavigate={(link) => {
          if (link === "AI Tools") {
            setFocusPhaseId(null);
            goTo(APP_STATES.AI_TOOLS);
          } else if (link === "Use Cases") {
            goTo(APP_STATES.METRO_MAP);
          }
        }}
      />

      <AnimatePresence mode="wait">
        {ctx.state === APP_STATES.HERO && (
          <HeroState
            key="hero"
            role={ctx.selectedStakeholderId}
            onRoleChange={setRole}
            onBuild={() => goTo(APP_STATES.METRO_MAP)}
          />
        )}

        {ctx.state === APP_STATES.METRO_MAP && (
          <MetroMapState
            key="metro-map"
            selectedStakeholderId={ctx.selectedStakeholderId}
            onSelectStakeholder={setRole}
            focusPhaseId={focusPhaseId}
            onFocusPhase={setFocusPhaseId}
            onSelectTask={openTask}
            report={report}
          />
        )}

        {ctx.state === APP_STATES.TASK_DETAIL_STATIC && (
          <TaskDetailOverlay
            key="task-detail-static"
            phase={activePhase}
            task={activeTask}
            selectedStakeholderId={ctx.selectedStakeholderId}
            savedScenarioIds={savedScenarioIds}
            onToggleSavedScenario={toggleSavedScenario}
            onBack={() => goTo(APP_STATES.METRO_MAP)}
            onPreviousTask={() => goToTaskEntry(previousTaskEntry)}
            onNextTask={() => goToTaskEntry(nextTaskEntry)}
            hasPreviousTask={Boolean(previousTaskEntry)}
            hasNextTask={Boolean(nextTaskEntry)}
            report={report}
          />
        )}

        {ctx.state === APP_STATES.AI_TOOLS && (
          <AIToolsPage key="ai-tools" savedToolIds={savedToolIds} onToggleSavedTool={toggleSavedTool} report={report} />
        )}
      </AnimatePresence>

      {STATES_WITH_CHAT.includes(ctx.state) && (
        <ChatBubbleWidget
          key={ctx.state}
          variant={ctx.state === APP_STATES.AI_TOOLS ? "tools" : "scenarios"}
          autoOpenDelayMs={ctx.state === APP_STATES.TASK_DETAIL_STATIC && taskUseCaseCount > 3 ? 5000 : 10000}
          openAfterScrollBottom={ctx.state === APP_STATES.TASK_DETAIL_STATIC && taskUseCaseCount > 3}
        />
      )}
      {favoriteToast && (
        <div className="fixed bottom-8 left-1/2 z-[120] -translate-x-1/2 rounded-full border border-white/85 bg-white/90 px-5 py-3 font-body text-sm font-bold text-[var(--color-brand)] shadow-[0_18px_46px_rgba(25,52,160,0.18)] backdrop-blur-xl">
          {favoriteToast}
        </div>
      )}
    </div>
  );
}
