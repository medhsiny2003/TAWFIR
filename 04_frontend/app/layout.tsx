import type { Metadata } from "next";
import { JetBrains_Mono, Inter } from "next/font/google";
import { UniversityNetwork } from "@/components/university-network";
import "./globals.css";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
export const metadata: Metadata = { title: "TAWFIR | Water Intelligence", description: "IoT predictive water-leak monitoring" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="fr"><body className={`${inter.variable} ${mono.variable}`}>{children}<UniversityNetwork /></body></html>; }
