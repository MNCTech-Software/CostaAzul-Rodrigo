import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { PROPERTY_CONFIG } from "@/config/property";
import { withBasePath } from "@/lib/base-path";
import "react-day-picker/style.css";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${PROPERTY_CONFIG.identity.name} | Studio para Temporada em Tamandaré/PE`,
  description: `${PROPERTY_CONFIG.identity.description} Reserve diretamente com ${PROPERTY_CONFIG.pricing.directBookingDiscountPercent}% OFF e calendário sincronizado em tempo real.`,
  keywords: [
    "Costa Azul Villa Carneiros",
    "Praia dos Carneiros",
    "Tamandaré PE",
    "aluguel por temporada Carneiros",
    "studio Villa Carneiros",
    "hospedagem Tamandaré",
  ],
  openGraph: {
    title: `${PROPERTY_CONFIG.identity.name} • Tamandaré/PE`,
    description: PROPERTY_CONFIG.identity.tagline,
    type: "website",
    locale: "pt_BR",
    images: [
      {
        url: withBasePath(PROPERTY_CONFIG.photos[0]?.url || ""),
        alt: PROPERTY_CONFIG.identity.name,
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${playfair.variable} ${jakarta.variable}`}>
      <body className="font-sans antialiased bg-sand-50 text-sand-900 selection:bg-ocean-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
