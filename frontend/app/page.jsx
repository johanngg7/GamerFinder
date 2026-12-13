"use client";

import { useAuth } from "@/lib/AuthContext";
import Link from "next/link";
import { useEffect } from "react";

export default function Home() {
  const { currentUser } = useAuth();
  return (
    <div>
      <h1>GamerFinder</h1>

      {currentUser && <Link href="/auth/reset-password">Reset Password</Link>}
    </div>
  );
}
