import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wine Cellar",
  description: "Personal wine cellar & AI sommelier",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Wine Cellar",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0c0a09",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-stone-950 text-stone-100 antialiased selection:bg-rose-500/30">
        {children}
      </body>
    </html>
  );
}