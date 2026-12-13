import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "../lib/AuthContext";
import "./styles.css";
import Navigation from "../components/Navigation";
import ProfileGate from "../components/ProfileGate";

export const metadata: Metadata = {
  title: "GamerFinder",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div id="root">
          <AuthProvider>
            <Navigation />
            <main className="page">
              <ProfileGate>{children}</ProfileGate>
            </main>
          </AuthProvider>
        </div>
      </body>
    </html>
  );
}
