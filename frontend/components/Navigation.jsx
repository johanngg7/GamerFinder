"use client";

import Link from "next/link";
import { useAuth } from "../lib/AuthContext";
import { doSignOut } from "../lib/FirebaseFunctions";

export default function Navigation() {
  const { currentUser } = useAuth();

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
      </ul>

      <ul className="navLinks">
        {currentUser ? (
          <>
            <li className="nav">
              <Link href="/profile">{currentUser.displayName ?? "Profile"}</Link>
            </li>
            <li className="nav">
              <button className="logoutButton" onClick={() => doSignOut()}>Log out</button>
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