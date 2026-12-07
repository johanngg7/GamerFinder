import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "../lib/AuthContext";
import "./styles.css";
import Navigation from "../components/Navigation";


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
          <main className="page">{children}</main>
          </AuthProvider>
          </div>
      </body>
    </html>
  );
}
