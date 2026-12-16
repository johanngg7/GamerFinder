"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/authFetch";
import Card from "@/components/Card";
import Button from "@/components/Button";
import FormField from "@/components/FormField";
import {
  PLATFORMS,
  REGIONS,
  LANGUAGES,
  EXPERIENCE_LEVELS,
  MAX_FAVORITES,
} from "@backend/profile/options";
import { platformName } from "@/app/(protected)/search/options";

function ProfileForm({ initial, title, redirectTo }) {
  const { refreshProfile } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [platforms, setPlatforms] = useState(initial?.profile?.platforms ?? []);
  const [favorites, setFavorites] = useState(initial?.favoriteGames?.map((g) => g.id) ?? []);
  const [allGames, setAllGames] = useState([]);

  useEffect(() => {
    const loadGames = async () => {
      try {
        const res = await authFetch("/api/games");
        const json = await res.json().catch(() => null);
        if (res.ok && json) setAllGames(json.games);
      } catch {}
    };
    loadGames();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const form = new FormData(event.target);
    const username = form.get("username").trim();
    const region = form.get("region");
    const experience = form.get("experience");
    const languages = form.getAll("languages");

    const gamingUsernames = {};
    for (const p of platforms) {
      const name = form.get(`gaming-${p}`)?.trim();
      if (name) {
        gamingUsernames[p] = name;
      }
    }

    try {
      if (!username) throw new Error("Please enter a username");
      if (username.length < 3 || username.length > 20) {
        throw new Error("Username must be 3 to 20 characters.");
      }
      if (!/^[A-Za-z0-9_]+$/.test(username)) {
        throw new Error("Username can only contain letters, numbers, and underscores.");
      }
      if (platforms.length === 0) throw new Error("Pick at least one platform.");
      if (languages.length === 0) throw new Error("Pick at least one language.");
      if (!REGIONS.includes(region)) throw new Error("Pick a region.");
      if (!EXPERIENCE_LEVELS.includes(experience)) throw new Error("Pick an experience level.");
    } catch (err) {
      console.log(err.message);
      setError(err.message);
      return;
    }

    try {
      const res = await authFetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          profile: { platforms, region, languages, experience, gamingUsernames, favoriteGames: favorites },
        }),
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
      router.replace(redirectTo);
    } catch {
      setError("Something went wrong. Please try again.");
    }
  };

  return (
    <div>
      <Card title={title}>
        <form onSubmit={handleSubmit}>
          <p>Username</p>
          <FormField
            id="username"
            name="username"
            type="text"
            placeholder="Username"
            defaultValue={initial?.username ?? ""}
            required
            autoFocus
          />

          <p>Platforms</p>
          {PLATFORMS.map((p) => (
            <div key={p}>
              <label>
                <input
                  type="checkbox"
                  checked={platforms.includes(p)}
                  onChange={() =>
                    setPlatforms((list) =>
                      list.includes(p) ? list.filter((x) => x !== p) : [...list, p],
                    )
                  }
                />
                {platformName(p)}
              </label>
              <input
                className="input"
                type="text"
                name={`gaming-${p}`}
                placeholder="Username (optional)"
                maxLength={32}
                defaultValue={initial?.profile?.gamingUsernames?.[p] ?? ""}
                disabled={!platforms.includes(p)}
              />
            </div>
          ))}

          <p>Region</p>
          <FormField
            as="select"
            id="region"
            name="region"
            defaultValue={initial?.profile?.region ?? ""}
            required
          >
            <option value="">Select a region</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </FormField>

          <p>Languages</p>
          {LANGUAGES.map((l) => (
            <label key={l}>
              <input
                type="checkbox"
                name="languages"
                value={l}
                defaultChecked={initial?.profile?.languages?.includes(l) ?? false}
              />
              {l}
            </label>
          ))}

          <p>Experience Level</p>
          <FormField
            as="select"
            id="experience"
            name="experience"
            defaultValue={initial?.profile?.experience ?? ""}
            required
          >
            <option value="">Select a level</option>
            {EXPERIENCE_LEVELS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </FormField>

          <p>Favorite Games (up to {MAX_FAVORITES})</p>
          {allGames.map((g) => (
            <label key={g._id}>
              <input
                type="checkbox"
                checked={favorites.includes(g._id)}
                disabled={!favorites.includes(g._id) && favorites.length >= MAX_FAVORITES}
                onChange={() =>
                  setFavorites((list) =>
                    list.includes(g._id) ? list.filter((x) => x !== g._id) : [...list, g._id],
                  )
                }
              />
              {g.name}
              <br />
            </label>
          ))}
          <br />
          <div>
            <Button type="submit">Enter</Button>
          </div>
          <br />
          {error && <p className="field-error">{error}</p>}
        </form>
      </Card>
    </div>
  );
}

export default ProfileForm;
