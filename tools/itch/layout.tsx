import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  // inline, because itch serves the page under a path of its own
  icons: { icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 256 256'%3E%3Cdefs%3E%3CclipPath id='o'%3E%3Ccircle cx='128' cy='128' r='112'/%3E%3C/clipPath%3E%3C/defs%3E%3Ccircle cx='128' cy='128' r='128' fill='%236e4d1b'/%3E%3Ccircle cx='128' cy='128' r='124' fill='%23d9b25e'/%3E%3Cg clip-path='url(%23o)'%3E%3Crect width='256' height='256' fill='%23e6e2c4'/%3E%3Cg transform='translate(-4 -28) scale(1.3)'%3E%3Cg transform='translate(11 32) scale(.89)'%3E%3Cpath d='M66 144 Q77 158 77 174 V188 L71 204 H114 L108 190 V172 L116 146Z' fill='%23241a16' /%3E%3Cg class='mw-sil-head' transform='rotate(4 92 176)'%3E%3Cpath d='M94 58 C118 54 132 66 132 88 Q133 95 129 99 Q131 107 137.58 109 Q144.58 114 143.58 116 Q140.58 121.4 132.500 126 Q134 129 134.500 130 L138 131 Q135 134 131 134.5 Q138 137 134 143 Q130 149 131 150 Q133 162 121 165 Q108 172 100 180 H80 Q61 164 59 128 C56 88 66 61 94 58 Z' fill='%23241a16' /%3E%3Cpath d='M131 97.500 l5 -3' fill='none' stroke='%23241a16' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round' /%3E%3Cpath d='M56 44 L122 18' fill='none' stroke='%23d9b25e' stroke-width='4' stroke-linecap='round' stroke-linejoin='round' /%3E%3Ccircle cx='88' cy='38' r='24' fill='%23241a16' /%3E%3Cpath d='M62 108 C50 70 74 50 98 50 C122 50 134 66 131 84 C118 78 102 86 96 104 C90 122 74 126 62 108Z' fill='%23241a16' /%3E%3Cpath d='M74 24 q16 -10 28 4' fill='none' stroke='%23d9b25e' stroke-width='1' stroke-linecap='round' stroke-linejoin='round' opacity='.75'/%3E%3Cpath d='M72 36 q18 -12 34 0' fill='none' stroke='%23d9b25e' stroke-width='1' stroke-linecap='round' stroke-linejoin='round' opacity='.75'/%3E%3Cpath d='M126 66 C104 58 80 72 74 104' fill='none' stroke='%23d9b25e' stroke-width='1' stroke-linecap='round' stroke-linejoin='round' opacity='.75'/%3E%3Cpath d='M116 58 C92 56 72 74 68 100' fill='none' stroke='%23d9b25e' stroke-width='1' stroke-linecap='round' stroke-linejoin='round' opacity='.75'/%3E%3Cpath d='M110 104 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M110 102 L86 106' fill='none' stroke='%23d9b25e' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round' /%3E%3Ccircle cx='87' cy='122' r='3' fill='%23d9b25e' /%3E%3C/g%3E%3Cpath d='M76 188 Q71 197 43.199999999999996 206 Q34 214 34 232 Q36 240 47.6 246 Q98 268 149.92 242 Q152.8 214 130 203 Q114 199 109 192 Q92.5 204 76 188Z' fill='%236b4a2e' /%3E%3Cpath d='M75 191 L84 244 L109 214 L122 238 L112 194 Q92 205 75 191Z' fill='%234e3420' /%3E%3Cpath d='M75 176 Q92.5 186 110 180 L111 194 Q92.5 200 74 190Z' fill='%23efe4c8' /%3E%3Cpath d='M107 194.5 L93 188 Q90 197 93 206 L107 199.5 L120 206 Q123 197 120 188Z' fill='%238c2323' /%3E%3Cpath d='M103.5 193 h7 v8 h-7Z' fill='%238c2323' stroke='%23241a16' stroke-width='.9'/%3E%3Ccircle cx='107' cy='197' r='4' fill='%23d9b25e' /%3E%3C/g%3E%3C/g%3E%3C/g%3E%3C/svg%3E" },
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
