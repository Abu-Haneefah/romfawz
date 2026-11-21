import type { Metadata } from "next";
import { Montserrat, Inter } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Romfawz Travels & Tours | Hajj & Umrah Specialists",
  description:
    "Romfawz Travels and Tours provides premium Hajj and Umrah packages including registration, visa assistance, accommodation, meals, transport, and spiritual guidance.",
  keywords: ["Hajj", "Umrah", "Romfawz", "pilgrimage", "travel", "visa"],
  openGraph: {
    title: "Romfawz Travels & Tours | Hajj & Umrah Specialists",
    description: "Your journey of faith, perfectly guided.",
    type: "website",
    locale: "en_NG",
    siteName: "Romfawz Travels & Tours",
  },
  twitter: { card: "summary_large_image", title: "Romfawz Travels & Tours", description: "Your journey of faith, perfectly guided." },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${inter.variable} h-full`}
    >
      <body className="min-h-full flex flex-col antialiased">
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}

