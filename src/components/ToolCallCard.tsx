import React from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Layers,
  Loader2,
  RotateCcw,
  Terminal,
  XCircle,
} from "lucide-react";
import type { CreateWorkspaceTaskInput, NiexToolPart } from "../types/niexcord";

interface ToolCallCardProps {
  part: NiexToolPart;
  onRetryTool?: (part: NiexToolPart) => void;
  onConfirmTask?: (toolCallId: string, input: CreateWorkspaceTaskInput) => void;
  onCancelTask?: (toolCallId: string) => void;
  onOpenWorkspace?: () => void;
}

export const ToolCallCard: React.FC<ToolCallCardProps> = ({
  part,
  onRetryTool,
  onConfirmTask,
  onCancelTask,
  onOpenWorkspace,
}) => {
  const friendlyToolTitle =
    part.toolName === "queryWorkspaceOverviewTool"
      ? "Workspace Overview"
      : "Create Workspace Task";

  if (part.state === "input-streaming") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="w-full min-w-0 rounded-xl border border-neutral-200 bg-white p-3.5 transition-all duration-200 dark:border-[#262626] dark:bg-black"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950 dark:text-white">
            <Terminal className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
            <span>{friendlyToolTitle}</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-500">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            <span>Building parameters</span>
          </span>
        </div>
        <p className="mt-2 animate-pulse font-mono-tabular text-xs text-neutral-600 dark:text-neutral-400">
          {part.partialInputText || "Preparing Zod-validated query parameters..."}
        </p>
      </div>
    );
  }

  if (part.state === "input-available") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="w-full min-w-0 rounded-xl border border-neutral-200 bg-white p-3.5 transition-all duration-200 dark:border-[#262626] dark:bg-black"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950 dark:text-white">
            <Layers className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
            <span>{friendlyToolTitle}</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-neutral-600 dark:text-neutral-300">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
            <span>Running validated tool</span>
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
          {part.toolName === "queryWorkspaceOverviewTool" && part.input ? (
            <>
              <span>
                Scope: <strong className="text-neutral-950 dark:text-white">{part.input.scope}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Error simulation:{" "}
                <strong className="text-neutral-950 dark:text-white">
                  {part.input.simulateError ? "Enabled" : "Off"}
                </strong>
              </span>
            </>
          ) : part.toolName === "createWorkspaceTaskTool" && part.input ? (
            <>
              <span>
                Task: <strong className="text-neutral-950 dark:text-white">{part.input.title}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Priority: {part.input.priority}</span>
              <span aria-hidden="true">·</span>
              <span>Due: {part.input.dueDate}</span>
            </>
          ) : null}
        </div>
      </div>
    );
  }

  if (part.state === "output-error") {
    return (
      <div
        role="alert"
        className="w-full min-w-0 rounded-xl border border-red-500/40 bg-red-500/5 p-4 transition-all duration-200"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Tool execution failed · {friendlyToolTitle}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
              {part.errorText || "An unexpected validation or runtime error interrupted tool execution."}
            </p>
          </div>
          {onRetryTool && (
            <button
              type="button"
              onClick={() => onRetryTool(part)}
              aria-label="Retry tool execution"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-neutral-950 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry Tool</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (part.toolName === "createWorkspaceTaskTool" && part.output) {
    const taskOutput = part.output;
    const isAwaiting = taskOutput.confirmationState === "awaiting";
    const isConfirmed = taskOutput.confirmationState === "confirmed";

    return (
      <div className="w-full min-w-0 rounded-xl border border-neutral-200 bg-white p-4 transition-all duration-200 dark:border-[#262626] dark:bg-black">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isConfirmed ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            ) : !isAwaiting ? (
              <XCircle className="h-4 w-4 text-neutral-500" aria-hidden="true" />
            ) : (
              <CheckSquare className="h-4 w-4 text-neutral-700 dark:text-neutral-300" aria-hidden="true" />
            )}
            <h4 className="font-display text-xs font-bold text-neutral-950 dark:text-white">
              {isAwaiting
                ? "Confirm New Workspace Task"
                : isConfirmed
                  ? "Workspace Task Added"
                  : "Task Creation Cancelled"}
            </h4>
          </div>
          <span className="font-mono-tabular text-[11px] text-neutral-500">
            Priority: {taskOutput.priority} · Due {taskOutput.dueDate}
          </span>
        </div>

        <p className="mt-2 text-sm font-medium text-neutral-950 dark:text-white">
          {taskOutput.title}
        </p>

        {isAwaiting && part.input ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onConfirmTask?.(part.toolCallId, part.input!)}
              aria-label={`Confirm and add task ${taskOutput.title}`}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-neutral-950 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Confirm &amp; Add Task</span>
            </button>
            <button
              type="button"
              onClick={() => onCancelTask?.(part.toolCallId)}
              aria-label={`Cancel adding task ${taskOutput.title}`}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 px-3.5 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:text-neutral-300 dark:hover:bg-[#121212]"
            >
              <span>Cancel</span>
            </button>
          </div>
        ) : (
          onOpenWorkspace && (
            <div className="mt-3 flex items-center justify-between border-t border-neutral-200 pt-2.5 dark:border-[#262626]">
              <span className="text-xs text-neutral-500">
                {isConfirmed
                  ? "Synced to Workspace -> Today."
                  : "No changes were saved to Workspace."}
              </span>
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-neutral-950 hover:underline dark:text-white"
              >
                <span>Open Workspace</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )
        )}
      </div>
    );
  }

  if (part.toolName === "queryWorkspaceOverviewTool" && part.output) {
    const overview = part.output;
    return (
      <div className="w-full min-w-0 space-y-3 rounded-xl border border-neutral-200 bg-white p-4 transition-all duration-200 dark:border-[#262626] dark:bg-black">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-display text-sm font-bold text-neutral-950 dark:text-white">
              Workspace Overview
            </h4>
            <p className="text-[11px] text-neutral-500">
              Scope: {overview.scope} · Updated {overview.generatedAt}
            </p>
          </div>
          {onOpenWorkspace && (
            <button
              type="button"
              onClick={onOpenWorkspace}
              aria-label="Open Workspace from tool result"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-[#121212]"
            >
              <span>Open Workspace</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-lg border border-neutral-200 px-3 py-2 dark:border-[#262626]">
            <p className="text-[11px] text-neutral-500">Due Tasks</p>
            <p className="mt-0.5 font-mono-tabular text-base font-bold text-neutral-950 dark:text-white">
              {overview.metrics.dueTasksCount}
            </p>
          </div>
          <div className="rounded-lg border border-neutral-200 px-3 py-2 dark:border-[#262626]">
            <p className="text-[11px] text-neutral-500">Completed</p>
            <p className="mt-0.5 font-mono-tabular text-base font-bold text-neutral-950 dark:text-white">
              {overview.metrics.completedTasksCount}
            </p>
          </div>
          <div className="rounded-lg border border-neutral-200 px-3 py-2 dark:border-[#262626]">
            <p className="text-[11px] text-neutral-500">Events</p>
            <p className="mt-0.5 font-mono-tabular text-base font-bold text-neutral-950 dark:text-white">
              {overview.metrics.upcomingEventsCount}
            </p>
          </div>
          <div className="rounded-lg border border-neutral-200 px-3 py-2 dark:border-[#262626]">
            <p className="text-[11px] text-neutral-500">Active Docks</p>
            <p className="mt-0.5 font-mono-tabular text-base font-bold text-neutral-950 dark:text-white">
              {overview.metrics.activeDocksCount}
            </p>
          </div>
        </div>

        {overview.tasks.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-[#262626]">
            <table className="w-full min-w-[360px] text-left text-xs">
              <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] text-neutral-500 dark:border-[#262626] dark:bg-[#121212]">
                <tr>
                  <th className="px-3 py-2 font-medium">Task</th>
                  <th className="px-3 py-2 font-medium">Scope</th>
                  <th className="px-3 py-2 font-medium">Due</th>
                  <th className="px-3 py-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-[#262626]">
                {overview.tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-neutral-50 dark:hover:bg-[#121212]/70">
                    <td className="px-3 py-2 font-medium text-neutral-950 dark:text-white">
                      {task.title}
                    </td>
                    <td className="px-3 py-2 text-neutral-500">{task.workspace}</td>
                    <td className="px-3 py-2 font-mono-tabular text-neutral-500">
                      {task.dueLabel}
                    </td>
                    <td className="px-3 py-2 text-right font-medium">
                      <span
                        className={
                          task.status === "Completed"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400"
                        }
                      >
                        {task.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(overview.events.length > 0 || overview.dockActivity.length > 0) && (
          <div className="grid grid-cols-1 gap-3 border-t border-neutral-200 pt-3 dark:border-[#262626] sm:grid-cols-2">
            {overview.events.length > 0 && (
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upcoming Calendar</span>
                </p>
                <ul className="space-y-1">
                  {overview.events.slice(0, 3).map((evt) => (
                    <li
                      key={evt.id}
                      className="flex items-center justify-between gap-2 text-xs text-neutral-700 dark:text-neutral-300"
                    >
                      <span className="truncate">{evt.title}</span>
                      <span className="shrink-0 font-mono-tabular text-[11px] text-neutral-500">
                        {evt.time}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {overview.dockActivity.length > 0 && (
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-neutral-500">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dock Activity</span>
                </p>
                <ul className="space-y-1">
                  {overview.dockActivity.slice(0, 3).map((dock) => (
                    <li
                      key={dock.dockId}
                      className="flex items-center justify-between gap-2 text-xs text-neutral-700 dark:text-neutral-300"
                    >
                      <span className="truncate font-medium">{dock.dockName}</span>
                      <span className="shrink-0 font-mono-tabular text-[11px] text-neutral-500">
                        {dock.unreadLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return null;
};
