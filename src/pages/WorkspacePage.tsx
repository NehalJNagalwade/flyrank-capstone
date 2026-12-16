import React, { useRef, useState } from "react";
import {
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Radio,
  Square,
  Sun,
  Trash2,
  User,
  X,
} from "lucide-react";
import type { CalendarEvent, WorkspaceNote, WorkspaceTask } from "../types/niexcord";
import { NiexAIEmblem } from "../components/NiexLogo";

interface WorkspacePageProps {
  tasks: WorkspaceTask[];
  notes: WorkspaceNote[];
  events: CalendarEvent[];
  onAddTask: (title: string, workspace: "Personal" | "Team") => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddNote: (title: string, body: string) => void;
  onAddEvent: (title: string, date: string, time: string, category: CalendarEvent["category"]) => void;
  onOpenNiexAI: () => void;
  onOpenRadio: () => void;
}

type WorkspaceSubView = "Today" | "Calendar" | "Notes";

export const WorkspacePage: React.FC<WorkspacePageProps> = ({
  tasks,
  notes,
  events,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddNote,
  onAddEvent,
  onOpenNiexAI,
  onOpenRadio,
}) => {
  const [workspaceScope, setWorkspaceScope] = useState<"Personal" | "Team">("Personal");
  const [subNav, setSubNav] = useState<WorkspaceSubView>("Today");
  const [taskInput, setTaskInput] = useState("");
  const [calendarView, setCalendarView] = useState<"Agenda" | "Week" | "Month">("Agenda");
  const [selectedDay, setSelectedDay] = useState(14);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState("");
  const [newEventTime, setNewEventTime] = useState("03:00 PM");
  const [newEventCategory, setNewEventCategory] = useState<CalendarEvent["category"]>("Focus");

  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const taskInputRef = useRef<HTMLInputElement | null>(null);
  const noteTitleInputRef = useRef<HTMLInputElement | null>(null);

  const scopedTasks = tasks.filter((t) => t.workspace === workspaceScope);

  const selectedDateStr = `2026-12-${String(selectedDay).padStart(2, "0")}`;
  const dayEvents = events.filter((e) => e.date === selectedDateStr);
  const desktopCanvasView: "Today" | "Notes" = subNav === "Notes" ? "Notes" : "Today";

  const weekDays = [
    { label: "S", day: 13 },
    { label: "M", day: 14 },
    { label: "T", day: 15 },
    { label: "W", day: 16 },
    { label: "T", day: 17 },
    { label: "F", day: 18 },
    { label: "S", day: 19 },
  ];

  const handleTaskSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!taskInput.trim()) return;
    onAddTask(taskInput.trim(), workspaceScope);
    setTaskInput("");
  };

  const handleEventSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newEventTitle.trim()) return;
    onAddEvent(newEventTitle.trim(), selectedDateStr, newEventTime, newEventCategory);
    setNewEventTitle("");
    setEventModalOpen(false);
  };

  const handleNoteSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!noteTitle.trim() || !noteBody.trim()) return;
    onAddNote(noteTitle.trim(), noteBody.trim());
    setNoteTitle("");
    setNoteBody("");
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-x-hidden lg:grid lg:grid-cols-[210px_1fr_360px]">
      <div className="shrink-0 border-b border-neutral-200 bg-white px-4 py-3 dark:border-[#262626] dark:bg-black lg:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              Workspace
            </h1>
            <select
              value={workspaceScope}
              onChange={(e) => setWorkspaceScope(e.target.value as "Personal" | "Team")}
              aria-label="Switch workspace scope"
              className="rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs font-medium text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-white"
            >
              <option value="Personal">Personal</option>
              <option value="Team">Team</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenNiexAI}
              aria-label="Open Niex AI from workspace"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 hover:bg-neutral-100 dark:border-[#262626] dark:hover:bg-[#121212]"
            >
              <NiexAIEmblem size={15} />
            </button>
            <button
              type="button"
              onClick={onOpenRadio}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-[#121212]"
            >
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Radio</span>
            </button>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Workspace sections"
          className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-[#262626] dark:bg-[#121212]"
        >
          {(
            [
              { id: "Today", icon: <Sun className="h-3.5 w-3.5" aria-hidden="true" /> },
              { id: "Calendar", icon: <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> },
              { id: "Notes", icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" /> },
            ] as const
          ).map((tab) => {
            const active = subNav === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubNav(tab.id)}
                className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-white text-neutral-950 shadow-xs dark:bg-[#262626] dark:text-white"
                    : "text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white"
                }`}
              >
                {tab.icon}
                <span>{tab.id}</span>
              </button>
            );
          })}
        </div>
      </div>

      <section
        aria-label="Workspace sub-navigation"
        className="hidden border-r border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-black lg:block"
      >
        <h1 className="font-display text-lg font-bold text-neutral-950 dark:text-white">
          Workspace
        </h1>

        <div className="mt-3 flex items-center gap-2">
          <div className="relative flex-1">
            <User
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500"
              aria-hidden="true"
            />
            <select
              value={workspaceScope}
              onChange={(e) => setWorkspaceScope(e.target.value as "Personal" | "Team")}
              aria-label="Switch workspace"
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-1.5 pr-2 pl-8 text-xs font-medium text-neutral-950 dark:border-[#262626] dark:bg-[#121212] dark:text-white"
            >
              <option value="Personal">Personal</option>
              <option value="Team">Team</option>
            </select>
          </div>
          <button
            type="button"
            onClick={onOpenNiexAI}
            aria-label="Open Niex AI assistant"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 hover:bg-neutral-100 dark:border-[#262626] dark:hover:bg-[#121212]"
          >
            <NiexAIEmblem size={16} />
          </button>
        </div>

        <nav aria-label="Workspace views" className="mt-4 space-y-1">
          <button
            type="button"
            onClick={() => setSubNav("Today")}
            aria-current={desktopCanvasView === "Today" ? "page" : undefined}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
              desktopCanvasView === "Today"
                ? "bg-neutral-100 text-neutral-950 dark:bg-[#171717] dark:text-white"
                : "text-neutral-600 hover:bg-neutral-100/60 dark:text-neutral-400 dark:hover:bg-[#121212]"
            }`}
          >
            <Sun className="h-4 w-4" aria-hidden="true" />
            <span>Today</span>
          </button>
          <button
            type="button"
            onClick={() => setSubNav("Notes")}
            aria-current={desktopCanvasView === "Notes" ? "page" : undefined}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
              desktopCanvasView === "Notes"
                ? "bg-neutral-100 text-neutral-950 dark:bg-[#171717] dark:text-white"
                : "text-neutral-600 hover:bg-neutral-100/60 dark:text-neutral-400 dark:hover:bg-[#121212]"
            }`}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Notes</span>
          </button>
        </nav>
      </section>

      <section
        aria-label="Tasks and notes canvas"
        className={`${
          subNav === "Calendar" ? "hidden lg:block" : "block flex-1"
        } min-h-0 min-w-0 overflow-x-hidden overflow-y-auto border-b border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-black sm:p-5 lg:border-r lg:border-b-0`}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-neutral-950 dark:text-white">
              {desktopCanvasView}
            </h2>
            <p className="text-xs text-neutral-500">Monday, December 14</p>
          </div>
          <button
            type="button"
            onClick={onOpenRadio}
            className="hidden items-center gap-1.5 rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-[#121212] lg:inline-flex"
          >
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Radio</span>
          </button>
        </div>

        {desktopCanvasView === "Today" ? (
          <>
            <form onSubmit={handleTaskSubmit} className="mb-5">
              <input
                ref={taskInputRef}
                type="text"
                value={taskInput}
                onChange={(event) => setTaskInput(event.target.value)}
                placeholder='Write anything... e.g. "Dentist fri 2pm", "Pay rent"'
                aria-label="Quick add task"
                className="w-full min-w-0 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-950 placeholder:text-neutral-500 focus:border-neutral-950 focus:outline-none dark:border-[#262626] dark:bg-[#121212] dark:text-white dark:focus:border-white"
              />
            </form>

            {scopedTasks.length === 0 ? (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-6 text-center dark:border-[#262626] dark:bg-[#121212]">
                <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                  No tasks in {workspaceScope}
                </p>
                <p className="mt-1 text-xs text-neutral-500">
                  Add a quick task above or ask Niex AI to plan your sprint.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => taskInputRef.current?.focus()}
                    className="rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
                  >
                    Add Sprint Task
                  </button>
                  <button
                    type="button"
                    onClick={onOpenNiexAI}
                    className="rounded-full border border-neutral-200 px-4 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-[#191919]"
                  >
                    Plan with Niex AI
                  </button>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {scopedTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 dark:border-[#262626] dark:bg-[#121212]"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      aria-label={`Toggle ${task.title}`}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      {task.completed ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-neutral-950 dark:text-white" aria-hidden="true" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-sm ${
                            task.completed
                              ? "text-neutral-500 line-through"
                              : "text-neutral-950 dark:text-white"
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] text-neutral-500">{task.dueLabel}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`Delete task ${task.title}`}
                      className="shrink-0 rounded p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-950 dark:hover:bg-neutral-800 dark:hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className="space-y-4">
            <form
              onSubmit={handleNoteSubmit}
              className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 dark:border-[#262626] dark:bg-[#121212]"
            >
              <input
                ref={noteTitleInputRef}
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title..."
                aria-label="Note title"
                className="mb-2 w-full bg-transparent text-sm font-semibold text-neutral-950 placeholder:text-neutral-500 focus:outline-none dark:text-white"
              />
              <textarea
                rows={2}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Write a note..."
                aria-label="Note content"
                className="w-full bg-transparent text-xs text-neutral-700 placeholder:text-neutral-500 focus:outline-none dark:text-neutral-300"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="submit"
                  className="rounded-lg bg-neutral-950 px-3 py-1 text-xs font-semibold text-white dark:bg-white dark:text-black"
                >
                  Save note
                </button>
              </div>
            </form>

            <div className="space-y-3">
              {notes.length === 0 ? (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-6 text-center dark:border-[#262626] dark:bg-[#121212]">
                  <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                    No notes yet
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Capture architecture decisions, checklists, or quick snippets.
                  </p>
                  <button
                    type="button"
                    onClick={() => noteTitleInputRef.current?.focus()}
                    className="mt-3 rounded-full bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
                  >
                    Write first note
                  </button>
                </div>
              ) : (
                notes.map((note) => (
                  <article
                    key={note.id}
                    className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-[#262626] dark:bg-[#121212]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-neutral-950 dark:text-white">
                        {note.title}
                      </h3>
                      <span className="shrink-0 font-mono-tabular text-[11px] text-neutral-500">
                        {note.updatedAt}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                      {note.body}
                    </p>
                  </article>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      <section
        aria-label="December 2026 Calendar"
        className={`${
          subNav === "Calendar" ? "block flex-1" : "hidden lg:block"
        } min-h-0 min-w-0 overflow-x-hidden overflow-y-auto bg-white p-4 dark:bg-black sm:p-5`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
              December 2026
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedDay((d) => Math.max(1, d - 1))}
                aria-label="Previous day"
                className="rounded p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#121212]"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDay((d) => Math.min(31, d + 1))}
                aria-label="Next day"
                className="rounded p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-[#121212]"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedDay(14)}
            className="whitespace-nowrap rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-950 dark:border-[#262626] dark:text-white"
          >
            Today
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Calendar view mode"
            className="inline-flex rounded-lg border border-neutral-200 bg-neutral-100 p-0.5 dark:border-[#262626] dark:bg-[#121212]"
          >
            {(["Agenda", "Week", "Month"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setCalendarView(mode)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                  calendarView === mode
                    ? "bg-white text-neutral-950 dark:bg-[#262626] dark:text-white"
                    : "text-neutral-500"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenNiexAI}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-medium text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-[#121212]"
            >
              <NiexAIEmblem size={14} />
              <span>Plan with Niex AI</span>
            </button>
            <button
              type="button"
              onClick={() => setEventModalOpen(true)}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-neutral-950 px-2.5 py-1 text-xs font-semibold text-white dark:bg-white dark:text-black"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New event</span>
            </button>
          </div>
        </div>

        {calendarView === "Month" ? (
          <div className="mt-4 grid grid-cols-7 gap-1 text-center">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, idx) => (
              <span key={`${d}-${idx}`} className="py-1 text-[11px] text-neutral-500">
                {d}
              </span>
            ))}
            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`rounded-full py-1.5 font-mono-tabular text-xs ${
                  selectedDay === day
                    ? "bg-neutral-950 font-semibold text-white dark:bg-white dark:text-black"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-[#121212]"
                }`}
              >
                {day}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-7 gap-1 border-b border-neutral-200 pb-3 text-center dark:border-[#262626]">
            {weekDays.map((item) => (
              <button
                key={item.day}
                type="button"
                onClick={() => setSelectedDay(item.day)}
                className="flex flex-col items-center gap-1"
              >
                <span className="text-[11px] text-neutral-500">{item.label}</span>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full font-mono-tabular text-xs font-semibold ${
                    selectedDay === item.day
                      ? "bg-neutral-950 text-white dark:bg-white dark:text-black"
                      : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-[#121212]"
                  }`}
                >
                  {item.day}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-4">
          <p className="text-xs font-semibold text-neutral-950 dark:text-white">
            December {selectedDay}, 2026
          </p>
          {dayEvents.length === 0 ? (
            <div className="mt-3 rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-center dark:border-[#262626] dark:bg-[#121212]">
              <p className="text-xs text-neutral-500">Nothing scheduled</p>
              <button
                type="button"
                onClick={() => setEventModalOpen(true)}
                className="mt-2.5 rounded-full bg-neutral-950 px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
              >
                Schedule Event
              </button>
            </div>
          ) : (
            <ul className="mt-2 space-y-2">
              {dayEvents.map((evt) => (
                <li
                  key={evt.id}
                  className="rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 dark:border-[#262626] dark:bg-[#121212]"
                >
                  <p className="text-xs font-semibold text-neutral-950 dark:text-white">
                    {evt.title}
                  </p>
                  <p className="mt-0.5 font-mono-tabular text-[11px] text-neutral-500">
                    {evt.time} · {evt.category}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {eventModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New calendar event"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onSubmit={handleEventSubmit}
            className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                New event — Dec {selectedDay}, 2026
              </h3>
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                aria-label="Close new event modal"
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                value={newEventTitle}
                onChange={(e) => setNewEventTitle(e.target.value)}
                placeholder="Event title..."
                aria-label="Event title"
                required
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
              />
              <input
                type="text"
                value={newEventTime}
                onChange={(e) => setNewEventTime(e.target.value)}
                placeholder="Time (e.g., 03:00 PM)"
                aria-label="Event time"
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
              />
              <select
                value={newEventCategory}
                onChange={(e) =>
                  setNewEventCategory(e.target.value as CalendarEvent["category"])
                }
                aria-label="Event category"
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
              >
                <option value="Focus">Focus</option>
                <option value="Meeting">Meeting</option>
                <option value="Personal">Personal</option>
              </select>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEventModalOpen(false)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:border-[#262626] dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
              >
                Save event
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
