import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  // inline, because itch serves the page under a path of its own
  icons: { icon: "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 256 256%22%3E%3Crect width=%22256%22 height=%22256%22 fill=%22%231f5044%22/%3E%3Cg transform=%22translate%2862 104%29 scale%281.32 1.32%29%22%3E%3Cpath d=%22M53.9 97.1Q63.8 97.1 71.4 93.3Q78.9 89.6 78.9 82Q78.9 74.5 70.8 70.5Q62.6 66.4 47.5 63.5Q32.5 60.5 25.7 58.3Q18.9 56 12.8 52.4Q0.6 45.2 0.6 30.1Q0.6 17.8 13.1 8.9Q25.6 0 47.2 0Q57.7 0 69 2.1Q80.3 4.3 83.1 4.3Q85.8 4.3 88 1.5H90.2L91.5 29.5H88.4Q78.9 17.5 68.6 10.2Q58.3 2.9 46.2 2.9Q34.1 2.9 27.4 6.9Q20.7 10.8 20.7 17.4Q20.7 24 28.6 27.5Q36.6 31.1 48.2 33.3Q59.8 35.5 63.5 36.3Q67.1 37.2 72.5 38.6Q78 40.1 81.4 41.7Q84.8 43.3 88.7 45.7Q92.5 48.1 94.7 51Q100 57.7 100 66.9Q100 81.8 86.7 90.9Q73.4 100 51.8 100Q40.6 100 26.1 97.9Q11.6 95.8 10 95.8Q7.3 95.8 4.7 100H2L0 67H3.3Q12 79.1 25.5 88.1Q39 97.1 53.9 97.1Z%22 fill=%22%23f4ead3%22 stroke=%22%23f4ead3%22 stroke-width=%228%22 stroke-linejoin=%22round%22/%3E%3C/g%3E%3Cpath d=%22M66 22 L128 82 L190 22%22 fill=%22none%22 stroke=%22%23c4892b%22 stroke-width=%2230%22/%3E%3C/svg%3E" },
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
