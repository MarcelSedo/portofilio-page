import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Miss Wren’s Home for Misplaced Masterpieces",
  description:
    "Play an archivist in a Victorian study: file British books, paintings, music, plays, films and buildings in time, untangle movements and makers, answer patrons’ letters and restore real paintings piece by piece.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
