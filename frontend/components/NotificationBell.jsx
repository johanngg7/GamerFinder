"use client";

import { useEffect, useState } from "react";
import { authFetch } from "../lib/authFetch";

const labels = {
  friendRequest: "Friend request",
  partyInvite: "Party invite",
  partyRequest: "Party join request",
  partyRequestAccepted: "Join request accepted",
  partyRequestDeclined: "Join request declined",
  partyMemberJoined: "Member joined",
  partyMemberLeft: "Member left",
  partyClosed: "Party closed"
};

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(null);

  useEffect(() => {
    if (reading !== null) {
      return;
    }
    const request = new AbortController();
    let timer;

    async function loadNotifications() {
      try {
        const response = await authFetch("/api/notifications", { signal: request.signal });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error);
        }
        if (!request.signal.aborted) {
          setItems(data.notifications);
          setUnread(data.unreadCount);
          setError("");
        }
      } catch (err) {
        if (!request.signal.aborted) {
          setError(err.message || "Could not load notifications.");
        }
      } finally {
        if (!request.signal.aborted) {
          timer = setTimeout(loadNotifications, 1000);
        }
      }
    }

    loadNotifications();
    return () => {
      request.abort();
      clearTimeout(timer);
    };
  }, [reading]);

  async function markRead(id) {
    setReading(id);
    try {
      const response = await authFetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error);
      }
      setError("");
    } catch (err) {
      setError(err.message || "Could not mark notification as read.");
    } finally {
      setReading(null);
    }
  }

  return (
    <div>
      <button type="button" aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open} onClick={() => setOpen(!open)}>
        Notifications{unread > 0 && " (" + unread + ")"}
      </button>
      {open && (
        <div>
          {error && <p className="field-error">{error}</p>}
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                {labels[item.kind] ?? "Notification"}: {item.name}
                {item.unread && (
                  <button type="button" disabled={reading !== null}
                    onClick={() => markRead(item.id)}>Mark read</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
