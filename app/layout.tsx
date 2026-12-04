import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Publio — One idea. Every platform.",
  description:
    "Plataforma SaaS de reaproveitamento inteligente de conteúdo com IA para criadores, marketing e empresas.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${instrumentSans.variable} h-full font-sans antialiased`}
    >
      <body className="min-h-full bg-[#020817] text-[#94a3b8] flex flex-col">
        {children}
      </body>
    </html>
  );
}
