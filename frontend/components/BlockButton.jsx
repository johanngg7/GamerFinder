"use client";

import { useState } from "react";
import Button from "@/components/Button";
import { authFetch } from "@/lib/authFetch";

export default function BlockButton({ userId, onBlocked }) {
  // if supplied, onBlocked will get called with the blocked userId in case parent wants to react to changes (like filter a user out)

  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  const handleBlock = async () => {
    setStatus("loading");
    setError("");
    try {
      const res = await authFetch("/api/blocks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) {
        throw new Error("Could not block that player");
      }
      setStatus("blocked");
      onBlocked?.(userId);
    } catch (err) {
      setError(err.message);
      setStatus("idle");
    }
  };

  if (status === "blocked") return <span className="muted">Blocked</span>;

  return (
    <div>
      <Button
        variant="secondary"
        type="button"
        disabled={status === "loading"}
        onClick={handleBlock}
      >
        {status === "loading" ? "Blocking..." : "Block"}
      </Button>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
