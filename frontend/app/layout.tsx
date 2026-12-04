import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "../lib/AuthContext";

export const metadata: Metadata = {
  title: "GamerFinder",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
