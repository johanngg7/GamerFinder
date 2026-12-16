"use client";

import { useState } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/authFetch";
import Card from "@/components/Card";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import { REPORT_REASONS } from "@backend/reports/options";

function ReportPage() {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const { elements } = event.target;
    const username = elements.username.value.trim();
    const reason = elements.reason.value;
    const details = elements.details.value.trim();

    if (!username) {
      setError("Enter a username.");
      return;
    }
    if (!REPORT_REASONS.includes(reason)) {
      setError("Choose a reason.");
      return;
    }

    try {
      const res = await authFetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, reason, details }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError("Could not send your report.");
        return;
      }
      setSent(true);
    } catch (err) {
      setError(err.message);
    }
  };

  if (sent) {
    return (
      <Card title="Report sent">
        <p>Thank you. An admin will review your report.</p>
        <Link href="/">Back home</Link>
      </Card>
    );
  }

  return (
    <Card title="Report a user">
      <form onSubmit={handleSubmit}>
        <FormField label="Username" id="username" name="username" type="text" required />
        <FormField as="select" label="Reason" id="reason" name="reason" required>
          <option value="">Select a reason</option>
          {REPORT_REASONS.map((r) => (
            <option key={r} value={r}>
              {r[0].toUpperCase() + r.slice(1)}
            </option>
          ))}
        </FormField>
        <FormField
          as="textarea"
          label="Details (optional)"
          id="details"
          name="details"
          maxLength={500}
        />
        {error && <p className="field-error">{error}</p>}
        <Button type="submit">{"Submit report"}</Button>
      </form>
    </Card>
  );
}

export default ReportPage;
