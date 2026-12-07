import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VDV HUB",
  description: "Conexões que geram negócios.",
  icons: {
    icon: [{ url: "/Logo-VDV-em-Dourado.ico", sizes: "any" }],
  },
  openGraph: {
    title: "VDV HUB",
    description: "Conexões que geram negócios.",
    url: "https://vdvnetwork.vercel.app",
    siteName: "VDV HUB",
    locale: "pt_BR",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
