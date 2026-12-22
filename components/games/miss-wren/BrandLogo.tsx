"use client";

// The Šedo & Sons crest: the wide version on screens, the tall one on phones.
// Standalone (itch) builds load the pictures relative to the page, so the folder works from any address.
const DIR = process.env.NEXT_PUBLIC_STANDALONE ? "brand/" : "/brand/";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <picture className={className}>
      <source media="(max-width: 640px)" srcSet={`${DIR}sedo-and-sons-mobile.webp`} />
      <img
        src={`${DIR}sedo-and-sons-web.webp`}
        alt="Šedo & Sons, purveyors of fine games, established 2026, Bratislava"
        style={{ display: "block", width: "100%", height: "auto" }}
      />
    </picture>
  );
}
