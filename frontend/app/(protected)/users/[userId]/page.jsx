"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/authFetch";
import Card from "@/components/Card";
import { useAuth } from "@/lib/AuthContext";
import { platformName } from "@/app/(protected)/search/options";
import { useParams } from "next/navigation";
import BlockButton from "@/components/BlockButton";

function UsersPage() {
  const { currentUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const { userId } = useParams();
  const router = useRouter();

  useEffect(() => {
    if (!currentUser) return;
    const load = async () => {
      try {
        const res = await authFetch(`/api/users/${userId}`);
        const json = await res.json().catch(() => null);
        if (!res.ok || !json) {
          throw new Error("Could not load profile.");
        }
        setData(json);
      } catch (err) {
        setError(err.message);
      }
    };

    load();
  }, [currentUser, userId]);

  if (error) return <p>{error}</p>;
  if (!data) return <p>Loading...</p>;

  const { username, profile } = data;

  if (!profile) return <p>No profile yet.</p>;

  return (
    <Card title={username}>
      <BlockButton userId={userId} onBlocked={() => router.replace("/profile/blocked")} />
      <p>Region: {profile.region}</p>
      <p>Experience: {profile.experience}</p>
      <p>Languages: {profile.languages.join(", ")}</p>
      <p>Platforms:</p>
      <ul>
        {profile.platforms.map((p) => (
          <li key={p}>
            {platformName(p)}
            {profile.gamingUsernames[p] ? `: ${profile.gamingUsernames[p]}` : ""}
          </li>
        ))}
      </ul>
      <p>Favorite Games:</p>
      <ul>
        {data.favoriteGames.map((game) => (
          <li key={game.id}>{game.name}</li>
        ))}
      </ul>
    </Card>
  );
}

export default UsersPage;
