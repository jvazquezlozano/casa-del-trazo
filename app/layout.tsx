import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Casa del Trazo — Galería Virtual",
  description:
    "Exposición 01: Grafito y oro. Del carboncillo al acrílico. Un recorrido virtual por los dibujos y lienzos del artista.",
  openGraph: {
    title: "Casa del Trazo — Galería Virtual",
    description:
      "Del carboncillo al acrílico. Un recorrido por los dibujos y lienzos del artista.",
    images: ["/images/6ab12de0.jpeg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0E0E0D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${cormorant.variable} ${dmSans.variable} bg-[#0E0E0D] text-[#F4F1EA] antialiased`}
    >
      <body className="font-sans bg-[#0E0E0D] text-[#F4F1EA] selection:bg-[#C8A96A]/30 selection:text-[#F4F1EA] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
