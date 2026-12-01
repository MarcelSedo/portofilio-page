import type { GearId } from "../config";

/** small line drawings for the forge: one for each thing you can buy, in the colour of the card */
const BOW = "M6 3 Q16 12 6 21";
const STRING = "M6 3 L6 21";
const SWORD = "M12 2 L12 15 M9 15 L15 15 M12 15 L12 20 M10.5 20 L13.5 20 M12 2 L10.5 5 M12 2 L13.5 5";
const PATHS: Record<GearId, string[]> = {
  bowTwin: [BOW, STRING, "M4 10 L20 10 M17 8 L20 10 L17 12", "M4 14 L20 14 M17 12 L20 14 L17 16"],
  bowSeek: [BOW, STRING, "M4 12 Q13 12 19 7 M16 6 L19 7 L18 10", "M5 12 L8 10 M5 12 L8 14"],
  bowHeart: ["M17 21 L17 11 M17 11 Q12 9 13 4 Q17 6 17 11 Q22 9 21 4 Q17 6 17 11", BOW, STRING, "M4 12 L14 12"],
  blade1: [SWORD, "M17 6 L19 6"],
  blade2: [SWORD, "M17 6 L19 6 M17 9 L19 9"],
  blade3: [SWORD, "M17 6 L19 6 M17 9 L19 9 M17 12 L19 12"],
  bladeRound: [SWORD, "M4 12 A8 8 0 1 0 6.5 6.2", "M6.5 6.2 L5 3.5 M6.5 6.2 L9.2 5.4"],
  bladeCleave: ["M3 20 L9 13 L11 16 L15 12 L21 20 Z", "M12 2 L12 13 M9.5 11 L14.5 11 M12 2 L10.8 4.5 M12 2 L13.2 4.5"],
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
