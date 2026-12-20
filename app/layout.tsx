import type { Metadata } from "next";
import "./globals.css";
import TopBar from "@/components/TopBar";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Ajaia Docs" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <TopBar userName={user?.name ?? null} />
        {children}
      </body>
    </html>
  );
}
