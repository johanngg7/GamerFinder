"use client";

import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import Card from "@/components/Card";

const steps = [
  { title: "Pick a game", text: "Choose from 20+ multiplayer games and the mode you want to play." },
  { title: "Find your people", text: "Join an open party or mark yourself available so hosts can invite you." },
  { title: "Squad up", text: "Chat with your party." },
];

export default function Home() {
  const { currentUser } = useAuth();

  return (
    <div>
      <section className="intro">
        <h1>
          Find your <span className="highlight-text">squad</span> in minutes.
        </h1>
        <p className="muted">
          GamerFinder matches you with players on your platform, in your region, who want to play
          the same game right now.
        </p>

        <div className="intro-buttons">
          {currentUser ? (
            <>
              <Link href="/search" className="btn btn-primary">Find a party</Link>
              <Link href="/games" className="btn btn-secondary">Browse games</Link>
            </>
          ) : (
            <>
              <Link href="/auth/register" className="btn btn-primary">Sign up free</Link>
              <Link href="/auth/login" className="btn btn-secondary">Log in</Link>
            </>
          )}
        </div>
      </section>

      <section className="landing-section">
        <h2>How it works</h2>
        <div className="card-grid">
          {steps.map((step, i) => (
            <Card key={step.title}>
              <div className="step-number">{i + 1}</div>
              <h3 className="card-title">{step.title}</h3>
              <p className="muted">{step.text}</p>
            </Card>
          ))}
        </div>
      </section>

      {!currentUser && (
        <section className="landing-section signup-box">
          <h2>Ready to play?</h2>
          <p className="muted">Free to use. Make an account and find a party in under a minute.</p>
          <Link href="/auth/register" className="btn btn-primary">Create your account</Link>
        </section>
      )}
    </div>
  );
}