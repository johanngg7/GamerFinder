"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useRouter } from "next/navigation";

function ProfileSetup() {
  const { currentUser, refreshProfile } = useAuth();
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
        throw new Error(
          "Username can only contain letters, numbers, and underscores.",
        );
      }
    } catch (err) {
      console.log(err.message);
      setError(err.message);
      return;
    }

    try {
      const token = await currentUser.getIdToken();
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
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
      <div className="card">
        <h1>Enter a username</h1>
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>
              Username:
              <br />
              <input
                name="username"
                id="username"
                type="text"
                placeholder="Username"
                required
                autoFocus={true}
              />
            </label>
          </div>

          <button className="button" type="submit">
            Enter
          </button>
        </form>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default ProfileSetup;
