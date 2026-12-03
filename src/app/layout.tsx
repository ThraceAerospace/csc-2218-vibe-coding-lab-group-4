import type { Metadata } from "next";
import "./globals.css";
import { GameProvider } from "./game-state";

export const metadata: Metadata = {
  title: "Spice Route Trading Game",
  description: "Navigate the spice trade between Lisbon and Goa.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col"><GameProvider>{children}</GameProvider></body>
    </html>
  );
}
