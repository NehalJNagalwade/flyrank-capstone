import React from "react";
import { AtSign, Bell, CheckCheck, Heart, UserPlus } from "lucide-react";
import type { NotificationItem, RoutePath } from "../types/niexcord";

interface NotificationsPageProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onFriendRequestAction: (notifId: string, decision: "accepted" | "declined") => void;
  onNavigate: (route: RoutePath) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  notifications,
  onMarkAllRead,
  onFriendRequestAction,
  onNavigate,
}) => {
  const unreadCount = notifications.filter((n) => !n.read).length;

  const getIcon = (type: NotificationItem["type"]) => {
    if (type === "friend_request") return <UserPlus className="h-4 w-4" aria-hidden="true" />;
    if (type === "moment_like") return <Heart className="h-4 w-4" aria-hidden="true" />;
    return <AtSign className="h-4 w-4" aria-hidden="true" />;
  };

  return (
    <div className="h-full overflow-y-auto bg-white px-6 py-8 dark:bg-black lg:px-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-neutral-950 dark:text-white" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-neutral-950 dark:text-white">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="font-mono-tabular text-xs text-neutral-500">
                · {unreadCount} unread
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-100 dark:border-[#262626] dark:text-white dark:hover:bg-[#121212]"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark all as read</span>
          </button>
        </div>

        <ul className="space-y-3">
          {notifications.map((notif) => (
            <li
              key={notif.id}
              className={`rounded-xl border p-4 transition-colors ${
                notif.read
                  ? "border-neutral-200 bg-white dark:border-[#262626] dark:bg-[#121212]"
                  : "border-neutral-950 bg-neutral-50 dark:border-neutral-500 dark:bg-[#171717]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-950 dark:border-[#262626] dark:bg-black dark:text-white">
                    {getIcon(notif.type)}
                  </span>
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate(notif.route)}
                      className="text-left text-sm font-semibold text-neutral-950 hover:underline dark:text-white"
                    >
                      {notif.title}
                    </button>
                    <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
                      {notif.detail}
                    </p>

                    {notif.type === "friend_request" && (
                      <div className="mt-3 flex items-center gap-2">
                        {notif.actionState === "pending" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onFriendRequestAction(notif.id, "accepted")}
                              className="rounded-lg bg-neutral-950 px-3 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => onFriendRequestAction(notif.id, "declined")}
                              className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:border-[#262626] dark:text-neutral-300"
                            >
                              Decline
                            </button>
                          </>
                        ) : (
                          <span className="text-xs font-medium text-neutral-500 capitalize">
                            Request {notif.actionState}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <span className="font-mono-tabular text-[11px] text-neutral-500">
                  {notif.timestamp}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
