import type { Metadata } from "next";
import "./globals.css";
import { AppStateProvider } from "@/state/store";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Campus Early Support · Team 113 Prototype",
  description: "Choose the help you need. Synthetic university student support simulation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AppStateProvider>
          <AppShell>{children}</AppShell>
        </AppStateProvider>
      </body>
    </html>
  );
}
