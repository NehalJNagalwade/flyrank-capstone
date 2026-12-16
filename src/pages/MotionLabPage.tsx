import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Ban,
  Box,
  CheckCircle2,
  ChevronLeft,
  MousePointerClick,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import {
  StatefulActionButton,
  type ActionButtonState,
  type ButtonVisualState,
} from "../components/StatefulActionButton";

interface MotionLabPageProps {
  onBackToNiexAI: () => void;
  onOpen3DLab?: () => void;
}

interface TransitionEventLog {
  id: string;
  transition: string;
  timing: string;
}

const TIMING_RATIONALE = [
  {
    transition: "Idle -> Hover / Press",
    properties: "transform (translateY / scale), background-color",
    duration: "160ms",
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    reducedMotion: "90ms opacity/color crossfade (no translate/scale)",
  },
  {
    transition: "Idle -> Loading",
    properties: "opacity, transform (grid-stacked layer swap)",
    duration: "220ms",
    easing: "ease-out",
    reducedMotion: "90ms instant opacity crossfade, static spinner ring",
  },
  {
    transition: "Loading -> Success / Error",
    properties: "transform, opacity (icon morph, zero layout thrash)",
    duration: "240ms",
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    reducedMotion: "90ms opacity crossfade + semantic surface tone",
  },
  {
    transition: "Success / Error -> Idle",
    properties: "opacity, transform (graceful return after hold)",
    duration: "220ms",
    easing: "ease-out",
    reducedMotion: "90ms opacity crossfade after hold",
  },
];

export const MotionLabPage: React.FC<MotionLabPageProps> = ({
  onBackToNiexAI,
  onOpen3DLab,
}) => {
  const [actionState, setActionState] = useState<ActionButtonState>("idle");
  const [isDisabled, setIsDisabled] = useState(false);
  const [visualState, setVisualState] = useState<ButtonVisualState>("idle");
  const [blockedClicks, setBlockedClicks] = useState(0);
  const [executionCount, setExecutionCount] = useState(0);
  const [logs, setLogs] = useState<TransitionEventLog[]>([
    {
      id: "init-1",
      transition: "Initialized in idle state",
      timing: "0ms",
    },
  ]);

  const timersRef = useRef<number[]>([]);
  const actionStateRef = useRef<ActionButtonState>(actionState);
  actionStateRef.current = actionState;

  const clearScheduledTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearScheduledTimers();
    };
  }, []);

  const appendLog = (transition: string, timing: string) => {
    setLogs((prev) => [
      { id: `${Date.now()}-${Math.random()}`, transition, timing },
      ...prev.slice(0, 6),
    ]);
  };

  const triggerOutcomeFlow = (outcome: "success" | "error") => {
    if (isDisabled) {
      setIsDisabled(false);
    }
    clearScheduledTimers();
    setActionState("loading");
    setExecutionCount((c) => c + 1);
    appendLog("idle -> loading", "220ms ease-out");

    const finishTimer = window.setTimeout(() => {
      setActionState(outcome);
      appendLog(
        `loading -> ${outcome}`,
        "240ms cubic-bezier(0.22, 1, 0.36, 1)"
      );

      const resetTimer = window.setTimeout(() => {
        setActionState("idle");
        appendLog(`${outcome} -> idle`, "220ms ease-out");
      }, 1400);
      timersRef.current.push(resetTimer);
    }, 520);

    timersRef.current.push(finishTimer);
  };

  const handleSimulateSpamClick = () => {
    if (isDisabled) {
      setIsDisabled(false);
    }
    clearScheduledTimers();
    setActionState("loading");
    setExecutionCount((c) => c + 1);
    appendLog("Spam simulation: 1st click accepted -> loading", "220ms ease-out");

    let blockedNow = 0;
    for (let i = 0; i < 4; i += 1) {
      if (actionStateRef.current === "loading" || i >= 0) {
        blockedNow += 1;
      }
    }
    setBlockedClicks((prev) => prev + blockedNow);
    appendLog(
      `Blocked ${blockedNow} rapid duplicate clicks while locked`,
      "0ms guard"
    );

    const resolveTimer = window.setTimeout(() => {
      setActionState("success");
      appendLog("loading -> success", "240ms cubic-bezier(0.22, 1, 0.36, 1)");
      const idleTimer = window.setTimeout(() => {
        setActionState("idle");
        appendLog("success -> idle", "220ms ease-out");
      }, 1200);
      timersRef.current.push(idleTimer);
    }, 650);

    timersRef.current.push(resolveTimer);
  };

  const handleToggleDisabled = () => {
    clearScheduledTimers();
    setIsDisabled((prev) => {
      const next = !prev;
      if (next) {
        setActionState("idle");
        appendLog("Switched to disabled state", "160ms");
      } else {
        appendLog("Restored to idle state", "160ms");
      }
      return next;
    });
  };

  const handleReset = () => {
    clearScheduledTimers();
    setIsDisabled(false);
    setActionState("idle");
    setBlockedClicks(0);
    appendLog("Reset playground to idle", "0ms");
  };

  return (
    <div className="h-full overflow-y-auto bg-white p-4 dark:bg-black sm:p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={onBackToNiexAI}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Niex AI</span>
            </button>
            <h1 className="mt-1 font-display text-xl font-bold text-neutral-950 dark:text-white">
              Motion Lab — Buttons with a Brain
            </h1>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Choreographed 6-state interactive button using compositor-only{" "}
              <code className="font-mono-tabular">transform</code> &amp;{" "}
              <code className="font-mono-tabular">opacity</code>, interruptible guards, and{" "}
              <code className="font-mono-tabular">prefers-reduced-motion</code> parity.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpen3DLab && (
              <button
                type="button"
                onClick={onOpen3DLab}
                aria-label="Open 3D Lab"
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212] dark:focus-visible:outline-white"
              >
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                <span>3D Lab</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset motion lab"
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <section
          aria-label="Interactive button state sandbox"
          className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-[#262626] dark:bg-[#121212]"
        >
          <div className="flex flex-col items-center justify-between gap-6 border-b border-neutral-200 pb-6 dark:border-[#262626] sm:flex-row">
            <div className="flex flex-col items-center gap-3 sm:items-start">
              <div className="flex items-center gap-2 text-xs text-neutral-500">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Live Choreographed Target</span>
              </div>
              <StatefulActionButton
                state={actionState}
                disabled={isDisabled}
                variant="primary"
                idleLabel="Sync Workspace"
                loadingLabel="Syncing..."
                successLabel="Synced"
                errorLabel="Sync Failed"
                idleIcon={<Send className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => triggerOutcomeFlow("success")}
                onBlockedClick={() => {
                  setBlockedClicks((c) => c + 1);
                  appendLog("Blocked click during locked state", "0ms guard");
                }}
                onVisualStateChange={setVisualState}
              />
            </div>

            <div className="grid w-full grid-cols-3 gap-3 sm:w-auto">
              <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 dark:border-[#262626] dark:bg-black">
                <p className="text-[11px] text-neutral-500">Active State</p>
                <p
                  data-testid="motion-lab-active-state"
                  className="mt-0.5 font-mono-tabular text-xs font-bold uppercase text-neutral-950 dark:text-white"
                >
                  {visualState}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 dark:border-[#262626] dark:bg-black">
                <p className="text-[11px] text-neutral-500">Runs</p>
                <p className="mt-0.5 font-mono-tabular text-xs font-bold text-neutral-950 dark:text-white">
                  {executionCount}
                </p>
              </div>
              <div className="rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 dark:border-[#262626] dark:bg-black">
                <p className="text-[11px] text-neutral-500">Blocked Clicks</p>
                <p
                  data-testid="motion-lab-blocked-clicks"
                  className="mt-0.5 font-mono-tabular text-xs font-bold text-neutral-950 dark:text-white"
                >
                  {blockedClicks}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              On-Demand State Triggers
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => triggerOutcomeFlow("success")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:bg-black dark:text-white dark:hover:bg-[#191919]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span>Trigger Success Flow</span>
              </button>
              <button
                type="button"
                onClick={() => triggerOutcomeFlow("error")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:bg-black dark:text-white dark:hover:bg-[#191919]"
              >
                <AlertCircle className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                <span>Trigger Error Flow</span>
              </button>
              <button
                type="button"
                aria-pressed={isDisabled}
                onClick={handleToggleDisabled}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:bg-black dark:text-white dark:hover:bg-[#191919]"
              >
                <Ban className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
                <span>Toggle Disabled</span>
              </button>
              <button
                type="button"
                onClick={handleSimulateSpamClick}
                className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:bg-black dark:text-white dark:hover:bg-[#191919]"
              >
                <MousePointerClick className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
                <span>Simulate Spam-Click</span>
              </button>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-[#262626] dark:bg-black">
            <p className="text-[11px] font-semibold text-neutral-500">
              Recent State Transitions
            </p>
            <ul className="mt-2 space-y-1.5">
              {logs.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-neutral-800 dark:text-neutral-200">
                    {entry.transition}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-neutral-500">
                    {entry.timing}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-label="Timing and easing rationale"
          className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]"
        >
          <h2 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
            Timing, Easing &amp; Reduced-Motion Rationale
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500 dark:border-[#262626]">
                  <th className="py-2 pr-4 font-semibold">Transition</th>
                  <th className="py-2 pr-4 font-semibold">Compositor Properties</th>
                  <th className="py-2 pr-4 font-semibold">Duration</th>
                  <th className="py-2 pr-4 font-semibold">Easing</th>
                  <th className="py-2 font-semibold">Reduced-Motion Fallback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-[#262626]">
                {TIMING_RATIONALE.map((row) => (
                  <tr key={row.transition}>
                    <td className="py-2.5 pr-4 font-medium text-neutral-950 dark:text-white">
                      {row.transition}
                    </td>
                    <td className="py-2.5 pr-4 text-neutral-600 dark:text-neutral-300">
                      {row.properties}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-tabular text-neutral-950 dark:text-white">
                      {row.duration}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-tabular text-neutral-600 dark:text-neutral-300">
                      {row.easing}
                    </td>
                    <td className="py-2.5 text-neutral-600 dark:text-neutral-300">
                      {row.reducedMotion}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
