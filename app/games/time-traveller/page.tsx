import type { Metadata } from "next";
import { MissWren } from "@/components/games/miss-wren/MissWren";
import { Discover } from "@/components/points/Discover";
import { cards } from "@/content/games/britain";

export const metadata: Metadata = {
  icons: { icon: "/miss-wren/icon.svg" },
  title: "Miss Wren’s Home for Misplaced Masterpieces – a game of British culture – Marcel Šedo",
  description:
    "Play an archivist in a Victorian study: file British books, paintings, music, plays and films in time, untangle movements and makers, answer patrons’ letters and restore real paintings piece by piece.",
};

export default function MissWrenPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-2 py-6 sm:px-6 sm:py-10">
      <Discover id="game-miss-wren" />
      <MissWren cards={cards} />
    </div>
  );
}
