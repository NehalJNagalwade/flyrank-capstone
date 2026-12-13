import React, { useState } from "react";
import { Bell, CalendarPlus, LogIn, Mic, MicOff, PhoneOff, Video, VideoOff, X } from "lucide-react";
import type { MeetingItem } from "../types/niexcord";

interface MeetingsPageProps {
  meetings: MeetingItem[];
  onCreateMeeting: (title: string) => MeetingItem;
  onScheduleMeeting: (title: string, timeLabel: string) => void;
}

export const MeetingsPage: React.FC<MeetingsPageProps> = ({
  meetings,
  onCreateMeeting,
  onScheduleMeeting,
}) => {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [activeMeeting, setActiveMeeting] = useState<MeetingItem | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  const [joinCode, setJoinCode] = useState("");
  const [scheduleTitle, setScheduleTitle] = useState("");
  const [scheduleTime, setScheduleTime] = useState("Friday · 4:00 PM");

  const handleInstantMeeting = () => {
    const created = onCreateMeeting("Instant Niexcord Room");
    setActiveMeeting(created);
  };

  const handleJoinSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!joinCode.trim()) return;
    const found = meetings.find(
      (m) => m.code.toLowerCase() === joinCode.trim().toLowerCase()
    );
    setActiveMeeting(
      found ?? {
        id: `meet-${Date.now()}`,
        title: `Room ${joinCode.trim()}`,
        code: joinCode.trim(),
        timeLabel: "Live now",
        host: "@neix",
        participantsCount: 2,
        status: "live",
      }
    );
    setJoinCode("");
    setJoinOpen(false);
  };

  const handleScheduleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!scheduleTitle.trim()) return;
    onScheduleMeeting(scheduleTitle.trim(), scheduleTime);
    setScheduleTitle("");
    setScheduleOpen(false);
  };

  return (
    <div className="h-full overflow-y-auto bg-white px-6 py-8 dark:bg-black lg:px-12">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
          Meetings
        </h1>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={handleInstantMeeting}
            className="flex flex-col items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 py-5 text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            <Video className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold">New meeting</span>
          </button>

          <button
            type="button"
            onClick={() => setJoinOpen(true)}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-5 py-5 text-neutral-950 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:bg-[#121212] dark:text-white dark:hover:bg-[#191919]"
          >
            <LogIn className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold">Join</span>
          </button>

          <button
            type="button"
            onClick={() => setScheduleOpen(true)}
            className="flex flex-col items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-5 py-5 text-neutral-950 transition-colors hover:bg-neutral-100 dark:border-[#262626] dark:bg-[#121212] dark:text-white dark:hover:bg-[#191919]"
          >
            <CalendarPlus className="h-5 w-5" aria-hidden="true" />
            <span className="text-xs font-semibold">Schedule</span>
          </button>
        </div>

        {bannerVisible && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-[#262626] dark:bg-[#121212]">
            <div className="flex items-center gap-2.5 text-xs text-neutral-700 dark:text-neutral-300">
              <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {alertsEnabled
                  ? "Meeting alerts are active for upcoming sessions."
                  : "Get a heads-up when a meeting starts or someone's waiting for you."}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {!alertsEnabled && (
                <button
                  type="button"
                  onClick={() => setAlertsEnabled(true)}
                  className="rounded-full bg-neutral-950 px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
                >
                  Turn on
                </button>
              )}
              <button
                type="button"
                onClick={() => setBannerVisible(false)}
                aria-label="Dismiss meeting notification banner"
                className="rounded p-1 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-neutral-800"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {activeMeeting && (
          <div
            role="region"
            aria-label="Active meeting room"
            className="mt-6 rounded-xl border border-neutral-200 bg-neutral-50 p-5 dark:border-[#262626] dark:bg-[#121212]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                  {activeMeeting.title}
                </h2>
                <p className="font-mono-tabular text-xs text-neutral-500">
                  Code: {activeMeeting.code} · {activeMeeting.participantsCount} participants
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMicOn((prev) => !prev)}
                  aria-label={micOn ? "Mute microphone" : "Unmute microphone"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
                >
                  {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setCamOn((prev) => !prev)}
                  aria-label={camOn ? "Turn off camera" : "Turn on camera"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
                >
                  {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMeeting(null)}
                  aria-label="Leave meeting"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <PhoneOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Leave</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 space-y-2.5">
          <h2 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            Upcoming meetings
          </h2>
          {meetings.map((meeting) => (
            <div
              key={meeting.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-[#262626] dark:bg-[#121212]"
            >
              <div>
                <p className="text-sm font-semibold text-neutral-950 dark:text-white">
                  {meeting.title}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500">
                  {meeting.timeLabel} · Host {meeting.host} ·{" "}
                  <span className="font-mono-tabular">{meeting.code}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveMeeting(meeting)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-neutral-900"
              >
                Join
              </button>
            </div>
          ))}
        </div>
      </div>

      {joinOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Join a meeting"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onSubmit={handleJoinSubmit}
            className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Join meeting
              </h2>
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                aria-label="Close join meeting modal"
                className="rounded p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              placeholder="Enter meeting code (e.g., niex-402-sys)"
              aria-label="Meeting code"
              required
              className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 font-mono-tabular text-sm text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:border-[#262626] dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
              >
                Join room
              </button>
            </div>
          </form>
        </div>
      )}

      {scheduleOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Schedule a meeting"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <form
            onSubmit={handleScheduleSubmit}
            className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-5 dark:border-[#262626] dark:bg-[#121212]"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-neutral-950 dark:text-white">
                Schedule meeting
              </h2>
              <button
                type="button"
                onClick={() => setScheduleOpen(false)}
                aria-label="Close schedule meeting modal"
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                value={scheduleTitle}
                onChange={(e) => setScheduleTitle(e.target.value)}
                placeholder="Meeting title..."
                aria-label="Meeting title"
                required
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
              />
              <input
                type="text"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                placeholder="Day & time..."
                aria-label="Meeting time"
                className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setScheduleOpen(false)}
                className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:border-[#262626] dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-neutral-950 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
              >
                Schedule
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
