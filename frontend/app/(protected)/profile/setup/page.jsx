"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/authFetch";
import Card from "@/components/Card";
import Button from "@/components/Button";
import FormField from "@/components/FormField";

function ProfileSetup() {
  const { refreshProfile } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const username = event.target.elements.username.value.trim();

    try {
      if (!username) throw new Error("Please enter a username");
      if (username.length < 3 || username.length > 20) {
        throw new Error("Username must be 3 to 20 characters.");
      }
      if (!/^[A-Za-z0-9_]+$/.test(username)) {
        throw new Error("Username can only contain letters, numbers, and underscores.");
      }
    } catch (err) {
      console.log(err.message);
      setError(err.message);
      return;
    }

    try {
      const res = await authFetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      if (!res.ok) {
        let data = {};
        try {
          data = await res.json();
        } catch {}
        setError(data.error || "Could not save your profile.");
        return;
      }
      await refreshProfile();
      router.replace("/");
    } catch {
      setError("Something went wrong. Please try again.");
    }
  };

  return (
    <div>
      <Card title="Enter a username">
        <form onSubmit={handleSubmit}>
          <FormField
            label="Username"
            id="username"
            name="username"
            type="text"
            placeholder="Username"
            required
            autoFocus
            error={error}
          />
          <Button type="submit">Enter</Button>
        </form>
      </Card>
    </div>
  );
}

export default ProfileSetup;
