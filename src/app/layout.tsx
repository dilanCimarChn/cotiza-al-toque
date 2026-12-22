import type { Metadata, Viewport } from "next";
import { Public_Sans } from "next/font/google";
import { AmplifyClientConfig } from "@/components/amplify-client-config";
import "./globals.css";

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Cotiza al Toque",
    template: "%s · Cotiza al Toque",
  },
  description:
    "Convierte un mensaje de WhatsApp en una cotización formal en PDF, revisada por el proveedor y lista para aceptar.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b5d4b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${publicSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AmplifyClientConfig />
        {children}
      </body>
    </html>
  );
}
