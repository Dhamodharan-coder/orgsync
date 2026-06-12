"use client";

import { useState, useMemo } from "react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Notification {
  id: string;
  content: string;
  type: string;
  entityType: string | null;
  entityId: string | null;
  read: boolean;
  createdAt: string;
}

interface NotificationsClientProps {
  initialNotifications: Notification[];
}

type FilterType = "all" | "unread";

function groupByDate(notifications: Notification[]) {
  const groups: Record<string, Notification[]> = {};

  notifications.forEach((n) => {
    const date = new Date(n.createdAt).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    if (!groups[date]) groups[date] = [];
    groups[date].push(n);
  });

  return groups;
}

export function NotificationsClient({
  initialNotifications,
}: NotificationsClientProps) {
  const [notifications, setNotifications] = useState<Notification[]>(
    initialNotifications
  );
  const [filter, setFilter] = useState<FilterType>("all");

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function markRead(id: string) {
    const notif = notifications.find((n) => n.id === id);
    if (notif?.read) return;

    // Optimistic
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );

    try {
      await fetch(`/api/notifications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read: true }),
      });
    } catch {
      toast.error("Failed to mark as read");
      // Revert
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: false } : n))
      );
    }
  }

  async function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Failed to mark all as read");
    }
  }

  const filtered = useMemo(() => {
    if (filter === "unread") return notifications.filter((n) => !n.read);
    return notifications;
  }, [notifications, filter]);

  const grouped = useMemo(() => groupByDate(filtered), [filtered]);
  const dateKeys = Object.keys(grouped);

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              filter === "all"
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors flex items-center gap-1.5 ${
              filter === "unread"
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Unread
            {unreadCount > 0 && (
              <Badge
                className={`h-5 min-w-5 flex items-center justify-center rounded-full text-xs px-1 ${
                  filter === "unread"
                    ? "bg-white text-indigo-600"
                    : "bg-indigo-100 text-indigo-700"
                }`}
              >
                {unreadCount}
              </Badge>
            )}
          </button>
        </div>

        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-3.5 w-3.5 mr-1" />
            Mark all read
          </Button>
        )}
      </div>

      {/* Notifications */}
      {dateKeys.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-center gap-3">
          <div className="rounded-full bg-gray-100 p-4">
            <Bell className="h-8 w-8 text-gray-400" />
          </div>
          <p className="text-gray-500 text-sm">
            {filter === "unread" ? "No unread notifications" : "No notifications yet"}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {dateKeys.map((date) => (
            <div key={date}>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                {date}
              </p>
              <div className="rounded-xl border border-gray-200 bg-white overflow-hidden divide-y divide-gray-100">
                {grouped[date].map((notif) => (
                  <button
                    key={notif.id}
                    onClick={() => markRead(notif.id)}
                    className={`w-full text-left flex items-start gap-3 px-4 py-3.5 hover:bg-gray-50 transition-colors ${
                      !notif.read ? "bg-indigo-50/40" : ""
                    }`}
                  >
                    <div className="mt-1.5 shrink-0">
                      {!notif.read ? (
                        <span className="block h-2 w-2 rounded-full bg-indigo-500" />
                      ) : (
                        <span className="block h-2 w-2 rounded-full bg-gray-200" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm leading-snug ${
                          !notif.read
                            ? "font-medium text-gray-900"
                            : "text-gray-600"
                        }`}
                      >
                        {notif.content}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-400">
                          {formatDistanceToNow(new Date(notif.createdAt), {
                            addSuffix: true,
                          })}
                        </span>
                        {notif.type && (
                          <Badge
                            variant="outline"
                            className="text-xs h-4 px-1.5 py-0"
                          >
                            {notif.type}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
