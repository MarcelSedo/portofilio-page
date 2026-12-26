/**
 * The Long Spring: a ride through the rot, in three modes (the story, The Wild Hunt, May Morning).
 * Engine, pixel art (drawn by code), UI and styles all live in this folder. The only files it loads are the
 * pictures in /public/long-spring.
 *
 *   import { LongSpring } from "@/games/long-spring";
 *   export default function Page() { return <LongSpring exitHref="/portfolio#games" />; }
 *
 * Add ?tune to the address to get sliders for speed, monsters and density.
 */
export { LongSpring, type LongSpringProps } from "./src/ui/LongSpring";
