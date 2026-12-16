"use client";

import Link from "next/link";
import { useAuth } from "../lib/AuthContext";
import { doSignOut } from "../lib/FirebaseFunctions";
import { useRouter } from "next/navigation";
import NotificationBell from "./NotificationBell";

export default function Navigation() {
  const { currentUser, username, role } = useAuth();
  const router = useRouter();

  return (
    <nav className="navbar">
      <Link href="/" className="logo">GamerFinder</Link>

      <ul className="navLinks">
        <li className="nav">
          <Link href="/games">Games</Link>
        </li>
        <li className="nav">
          <Link href="/search">Search</Link>
        </li>
        <li className="nav">
          <Link href="/party">My Party</Link>
        </li>
        <li className="nav">
          <Link href="/friends">Friends</Link>
        </li>
        <li className="nav">
          <Link href="/report">Report</Link>
        </li>
        {role === "admin" && 
        <li className="nav">
          <Link href="/admin">Admin</Link>
        </li>
        }
      </ul>

      <ul className="navLinks">
        {currentUser ? (
          <>
            <li className="nav">
              <NotificationBell key={currentUser.uid} />
            </li>
            <li className="nav">
              <Link href="/profile">{username ?? "Profile"}</Link>
            </li>
            <li className="nav">
              <button
                className="logoutButton"
                onClick={async () => {
                  await doSignOut();
                  router.push("/");
                }}
              >
                Log out
              </button>
            </li>
          </>
        ) : (
          <>
            <li className="nav">
              <Link href="/auth/login">Log in</Link>
            </li>
            <li className="nav">
              <Link href="/auth/register" className="signupButton">Sign up</Link>
            </li>
          </>
        )}
      </ul>
    </nav>
  );
}