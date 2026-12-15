import type { GearId } from "../config";

/** small line drawings for the forge: one for each thing you can buy, in the colour of the card */
const RIBBON = "M4 20 Q8 14 6 9 Q4 4 9 3";
const PATHS: Record<GearId, string[]> = {
  runeDeep: [RIBBON, "M9 3 Q14 6 12 11 Q10 16 15 20 Q18 21 20 18", "M13 8 L15 8 M12 13 L14 13 M15 17 L17 17"],
  trapRune: ["M12 4 L12 20", "M12 8 L17 5 M12 12 L7 9 M12 16 L17 13", "M3 21 Q8 17 12 21 Q16 17 21 21"],
  comp: ["M5 16 Q5 10 10 10 L15 10 Q19 10 19 14 L19 18", "M15 10 L17 5 L20 8 L18 10", "M7 16 L7 20 M10 16 L10 20 M16 16 L16 20 M19 18 L19 20", "M5 13 Q2 11 3 8"],
  compPack: ["M3 18 Q3 13 7 13 L10 13 Q13 13 13 16 L13 19", "M10 13 L11 10 L13 12", "M11 11 Q11 6 15 6 L18 6 Q21 6 21 9 L21 12", "M18 6 L19 3 L21 5"],
  trapLong: ["M2 15 Q6 10 10 15 Q14 20 18 15 Q20 12 22 15", "M2 18 L22 18", "M6 12 L6 9 M12 16 L12 12 M18 13 L18 10"],
  trapBurst: ["M12 3 L13.5 9 L19 6 L15 11 L21 13 L15 14.5 L18 20 L12.5 16 L10 21 L9.5 15 L3 16 L8 12 L4 7 L10 9 Z"],
  runeFire: ["M12 12 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0", "M12 7 L12 17 M12 9 L15 7 M12 12 L9 10", "M4 6 Q5 3 6 5 M18 5 Q19 2 20 5 M3 17 Q4 14 5 16 M19 17 Q20 14 21 16"],
  runeRoad: ["M8 22 L11 3 M16 22 L13 3", "M12 7 L12 9 M12 12 L12 14 M12 17 L12 20", "M4 10 L6 10 M18 10 L20 10"],
  shoe: ["M7 20 L5 9 Q5 3 12 3 Q19 3 19 9 L17 20", "M7 20 L9.5 20 L8.5 10 Q9 7 12 7 Q15 7 15.5 10 L14.5 20 L17 20", "M6 12 L7.2 12 M17 12 L18 12 M6.5 16 L7.7 16 M16.5 16 L17.5 16"],
  saddle: ["M3 12 Q12 6 21 12 Q18 17 12 15 Q6 17 3 12 Z", "M8 9 Q9 5 12 6", "M12 15 L12 21 M10 21 L14 21"],
  fodder: ["M12 22 L12 6", "M12 8 Q8 6 8 3 Q12 4 12 8 Q16 6 16 3 Q12 4 12 8", "M12 13 Q8 11 8 8 Q12 9 12 13 Q16 11 16 8 Q12 9 12 13", "M12 18 Q8 16 8 13 Q12 14 12 18 Q16 16 16 13 Q12 14 12 18"],
  leap: ["M3 18 Q9 3 19 8", "M19 8 Q21 9 21 12 Q18 12 17 10", "M16 6 L18 4 M14 9 L16 11", "M2 21 Q6 19 10 21 Q14 23 18 21 Q20 20 22 21"],
};
export function GearIcon({ id, size = 34 }: { id: GearId; size?: number }) {
  return (
    <svg className="ls-gear-ico" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[id].map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}
