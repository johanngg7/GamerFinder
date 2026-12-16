"use client";

import { useEffect, useState } from "react";
import { authFetch } from "@/lib/authFetch";
import { useAuth } from "@/lib/AuthContext";
import ProfileForm from "@/components/ProfileForm";

export default function EditProfilePage() {
  const { currentUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!currentUser) return;
    const load = async () => {
      try {
        const res = await authFetch("/api/profile");
        const json = await res.json().catch(() => null);
        if (!res.ok || !json) throw new Error("Could not load profile.");
        setData(json);
      } catch (err) {
        setError(err.message);
      }
    };
    load();
  }, [currentUser]);

  if (error) return <p>{error}</p>;
  if (!data) return <p>Loading...</p>;

  return <ProfileForm title="Edit profile" initial={data} redirectTo="/profile" />;
}
