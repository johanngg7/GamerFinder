"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";

export default function ProfileGate({ children }) {
  const { currentUser, profileComplete } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (currentUser && profileComplete === false && pathname !== "/profile/setup") {
      router.replace("/profile/setup");
    }
  }, [currentUser, profileComplete, pathname, router]);

  return children;
}
