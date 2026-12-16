"use client";

import { useAuth } from "@/lib/AuthContext";
import { useState, useEffect } from "react";
import { redirect } from "next/navigation";
import { authFetch } from "@/lib/authFetch";
import Card from "@/components/Card";
import Button from "@/components/Button";

function BlockedPage() {
  const { currentUser } = useAuth();
  const [blocked, setBlocked] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!currentUser) return;

    const load = async () => {
      try {
        const res = await authFetch("/api/blocks");
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
          throw new Error("Could not load blocked users");
        }
        setBlocked(data.blocked);
      } catch (err) {
        setError(err.message);
      }
    };

    load();
  }, [currentUser]);

  const handleUnblock = async (userId) => {
    setError("");
    try {
      const res = await authFetch(`/api/blocks/${userId}`, { method: "DELETE" });
      if (!res.ok) {
        throw new Error("Could not unblock that player.");
      }
      setBlocked((list) => list.filter((user) => user.userId !== userId));
    } catch (err) {
      setError(err.message);
    }
  };

  if (!currentUser) redirect("/auth/login");

  return (
    <Card title="Blocked users">
      {error && <p className="field-error">{error}</p>}
      {blocked === null && !error && <p>Loading...</p>}
      {blocked && blocked.length === 0 && <p>You haven&apos;t blocked anyone.</p>}
      {blocked && blocked.length > 0 && (
        <ul>
          {blocked.map((b) => (
            <li key={b.userId}>
              {b.username ?? "Unknown player"}{" "}
              <Button variant="secondary" type="button" onClick={() => handleUnblock(b.userId)}>
                Unblock
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default BlockedPage;
