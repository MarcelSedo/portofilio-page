import { MissWren } from "@/components/games/miss-wren/MissWren";
import { cards } from "@/content/games/britain";

// Standalone build: the Daily Folio shows as SOON until its scores can reach the portfolio server.
export default function MissWrenStandalone() {
  return (
    <div className="mx-auto w-full max-w-7xl px-2 py-6 sm:px-6 sm:py-10">
      <MissWren cards={cards} dailySoon />
    </div>
  );
}
