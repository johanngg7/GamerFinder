"use client";

import { useEffect, useState } from "react";
import { authFetch } from "@/lib/authFetch";
import { useAuth } from "@/lib/AuthContext";
import Card from "@/components/Card";
import Button from "@/components/Button";
import FormField from "@/components/FormField";

function AdminPage() {
  const { currentUser } = useAuth();
  const [reports, setReports] = useState(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState({});

  useEffect(() => {
    if (!currentUser) return;
    const load = async () => {
      try {
        const res = await authFetch("/api/admin/reports");
        const json = await res.json().catch(() => null);
        if (res.status === 403) throw new Error("You do not have access to this page.");
        if (!res.ok || !json) {
          throw new Error("Could not load reports.");
        }
        setReports(json.reports);
      } catch (err) {
        setError(err.message);
      }
    };
    load();
  }, [currentUser]);

  const handleReview = async (id, status) => {
    setError("");
    try {
      const res = await authFetch(`/api/admin/reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote: notes[id] ?? "" }),
      });
      if (!res.ok) {
        setError("Could not update the report.");
        return;
      }
      setReports((list) => list.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  if (!reports) return error ? <p>{error}</p> : <p>Loading...</p>;

  return (
    <div>
      <h1>Open reports</h1>
      {error && <p className="field-error">{error}</p>}
      {reports.length === 0 && <p className="muted">No open reports.</p>}

      {reports.map((r) => (
        <div key={r.id}>
          <Card title={`${r.reportedUsername} reported by ${r.reporterUsername}`}>
            <p>Reason: {r.reason}</p>
            {r.details && <p>Details: {r.details}</p>}
            <p className="muted">{new Date(r.createdAt).toLocaleString()}</p>
            <FormField
              as="textarea"
              label="Note (optional)"
              id={`note-${r.id}`}
              maxLength={500}
              value={notes[r.id] ?? ""}
              onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
            />
            <Button type="button" variant="success" onClick={() => handleReview(r.id, "resolved")}>
              Resolve
            </Button>
            <Button type="button" variant="secondary" onClick={() => handleReview(r.id, "dismissed")}>
              Dismiss
            </Button>
          </Card>
          <br />
        </div>
      ))}
    </div>
  );
}

export default AdminPage;
