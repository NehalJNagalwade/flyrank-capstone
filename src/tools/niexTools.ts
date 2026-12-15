import { z } from "zod";
import { INITIAL_DOCKS, INITIAL_EVENTS, INITIAL_TASKS } from "../data/mockData";
import type {
  CalendarEvent,
  CreateTaskToolOutput,
  CreateWorkspaceTaskInput,
  Dock,
  WorkspaceOverviewOutput,
  WorkspaceOverviewToolInput,
  WorkspaceTask,
} from "../types/niexcord";

export const queryWorkspaceOverviewInputSchema = z.object({
  scope: z.enum(["today", "tasks", "calendar", "all"]),
  simulateError: z.boolean().optional(),
});

export const createWorkspaceTaskInputSchema = z.object({
  title: z.string().trim().min(2).max(120),
  priority: z.enum(["high", "medium", "low"]),
  dueDate: z.string().trim().min(1).max(40),
});

export interface WorkspaceToolExecutionContext {
  tasks?: WorkspaceTask[];
  events?: CalendarEvent[];
  docks?: Dock[];
}

export const queryWorkspaceOverviewTool = {
  name: "queryWorkspaceOverviewTool" as const,
  description:
    "Queries due tasks, completed tasks, upcoming December 2026 calendar events, and active Dock activity across the user's Workspace.",
  inputSchema: queryWorkspaceOverviewInputSchema,
  async execute(
    rawInput: WorkspaceOverviewToolInput,
    context?: WorkspaceToolExecutionContext
  ): Promise<WorkspaceOverviewOutput> {
    const input = queryWorkspaceOverviewInputSchema.parse(rawInput);

    if (input.simulateError) {
      throw new Error(
        "Workspace telemetry sync failed: upstream index timeout while reading calendar & task partitions."
      );
    }

    const sourceTasks = context?.tasks ?? INITIAL_TASKS;
    const sourceEvents = context?.events ?? INITIAL_EVENTS;
    const sourceDocks = context?.docks ?? INITIAL_DOCKS;

    const dueTasksCount = sourceTasks.filter((t) => !t.completed).length;
    const completedTasksCount = sourceTasks.filter((t) => t.completed).length;
    const joinedDocks = sourceDocks.filter((d) => d.joined);

    const includeTasks = input.scope === "all" || input.scope === "today" || input.scope === "tasks";
    const includeEvents = input.scope === "all" || input.scope === "today" || input.scope === "calendar";

    return {
      scope: input.scope,
      generatedAt: "Just now",
      metrics: {
        dueTasksCount,
        completedTasksCount,
        upcomingEventsCount: sourceEvents.length,
        activeDocksCount: joinedDocks.length,
      },
      tasks: includeTasks
        ? sourceTasks.slice(0, 6).map((t) => ({
            id: t.id,
            title: t.title,
            dueLabel: t.dueLabel,
            status: t.completed ? "Completed" : "Due",
            workspace: t.workspace,
          }))
        : [],
      events: includeEvents
        ? sourceEvents.slice(0, 5).map((e) => ({
            id: e.id,
            title: e.title,
            date: e.date,
            time: e.time,
            category: e.category,
          }))
        : [],
      dockActivity: joinedDocks.slice(0, 4).map((d) => ({
        dockId: d.id,
        dockName: d.name,
        unreadLabel: d.unreadLabel ?? `${d.posts.length} posts`,
        lastActivity: d.lastActivity ?? "Active now",
      })),
    };
  },
};

export const createWorkspaceTaskTool = {
  name: "createWorkspaceTaskTool" as const,
  description:
    "Stages a new Workspace task with title, priority, and due date for explicit user confirmation before mutating Workspace state.",
  inputSchema: createWorkspaceTaskInputSchema,
  async execute(rawInput: CreateWorkspaceTaskInput): Promise<CreateTaskToolOutput> {
    const input = createWorkspaceTaskInputSchema.parse(rawInput);
    return {
      taskId: `staged-task-${Date.now()}`,
      title: input.title,
      priority: input.priority,
      dueDate: input.dueDate,
      confirmationState: "awaiting",
    };
  },
};

export type DetectedToolCall =
  | {
      toolName: "queryWorkspaceOverviewTool";
      input: WorkspaceOverviewToolInput;
    }
  | {
      toolName: "createWorkspaceTaskTool";
      input: CreateWorkspaceTaskInput;
    };

export function detectRequestedTool(message: string): DetectedToolCall | null {
  const normalized = message.trim();
  const lower = normalized.toLowerCase();

  if (
    lower.includes("error state") ||
    lower.includes("test tool error") ||
    lower.includes("simulate error") ||
    lower.includes("simulateerror")
  ) {
    return {
      toolName: "queryWorkspaceOverviewTool",
      input: { scope: "all", simulateError: true },
    };
  }

  if (
    lower.includes("add workspace task") ||
    lower.includes("create task") ||
    lower.includes("add task") ||
    lower.includes("create workspace task")
  ) {
    const quotedMatch = normalized.match(/["']([^"']{2,100})["']/);
    const afterColon = normalized.includes(":")
      ? normalized.split(":").slice(1).join(":").trim()
      : "";
    const extractedTitle =
      quotedMatch?.[1] ||
      (afterColon.length >= 2 ? afterColon : "Audit FE-07 accessibility contrast & mobile breakpoints");

    const priority: "high" | "medium" | "low" = lower.includes("low")
      ? "low"
      : lower.includes("medium")
        ? "medium"
        : "high";

    return {
      toolName: "createWorkspaceTaskTool",
      input: {
        title: extractedTitle.slice(0, 120),
        priority,
        dueDate: "Dec 16, 2026",
      },
    };
  }

  if (
    lower.includes("workspace tool") ||
    lower.includes("workspace overview") ||
    lower.includes("query workspace") ||
    lower.includes("check my tasks") ||
    lower.includes("upcoming calendar")
  ) {
    const scope: WorkspaceOverviewToolInput["scope"] = lower.includes("calendar")
      ? "calendar"
      : lower.includes("today")
        ? "today"
        : lower.includes("tasks")
          ? "tasks"
          : "all";

    return {
      toolName: "queryWorkspaceOverviewTool",
      input: { scope, simulateError: false },
    };
  }

  return null;
}
