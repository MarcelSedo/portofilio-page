import type { Metadata } from "next";
import { CircumlocutionOffice } from "@/games/circumlocution-office";

export const metadata: Metadata = {
  title: "The Circumlocution Office – Marcel Šedo",
  description:
    "A game after Charles Dickens: walk the corridors of the office of How Not To Do It, find the loopholes in the Clerk's Manual, help whom you can, and keep out of Mr Barnacle's sight.",
};

export default function CircumlocutionOfficePage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-2 py-6 sm:px-6 sm:py-10">
      <CircumlocutionOffice exitHref="/portfolio#games" exitLabel="Back to the portfolio" />
    </div>
  );
}
