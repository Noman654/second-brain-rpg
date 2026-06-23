import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { SpeedInsights } from '@vercel/speed-insights/next';

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Second Brain RPG",
  description: "Gamified PARA Method",
};

import { WebLLMProvider } from '@/components/providers/WebLLMProvider';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <AuthProvider>
          <WebLLMProvider>
            {children}
          </WebLLMProvider>
        </AuthProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
