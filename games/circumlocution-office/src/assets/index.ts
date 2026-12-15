/* Every picture of the game, imported so that Next bundles it (nothing goes in public/). */
import i_archive_jpg from "./archive.jpg";
import i_cashier_jpg from "./cashier.jpg";
import i_cashier_fg_png from "./cashier_fg.png";
import i_copying_jpg from "./copying.jpg";
import i_face0_jpg from "./face0.jpg";
import i_face0_fg_png from "./face0_fg.png";
import i_face1_jpg from "./face1.jpg";
import i_face1_fg_png from "./face1_fg.png";
import i_face2_jpg from "./face2.jpg";
import i_face2_fg_png from "./face2_fg.png";
import i_face3_jpg from "./face3.jpg";
import i_face3_fg_png from "./face3_fg.png";
import i_hound_jpg from "./hound.jpg";
import i_hound_fg_png from "./hound_fg.png";
import i_office_jpg from "./office.jpg";
import i_office_fg_png from "./office_fg.png";
import i_post_jpg from "./post.jpg";
import i_post_fg_png from "./post_fg.png";
import i_quill_jpg from "./quill.jpg";
import i_quill_fg_png from "./quill_fg.png";
import i_stationery_jpg from "./stationery.jpg";
import i_tea_jpg from "./tea.jpg";
import i_waiting_jpg from "./waiting.jpg";
import i_wc_jpg from "./wc.jpg";
import i_wobbler_jpg from "./wobbler.jpg";
import i_wobbler_fg_png from "./wobbler_fg.png";

const url = (m: string | { src: string }) => (typeof m === "string" ? m : m.src);

export const ASSETS: Record<string, string> = {
  "archive.jpg": url(i_archive_jpg),
  "cashier.jpg": url(i_cashier_jpg),
  "cashier_fg.png": url(i_cashier_fg_png),
  "copying.jpg": url(i_copying_jpg),
  "face0.jpg": url(i_face0_jpg),
  "face0_fg.png": url(i_face0_fg_png),
  "face1.jpg": url(i_face1_jpg),
  "face1_fg.png": url(i_face1_fg_png),
  "face2.jpg": url(i_face2_jpg),
  "face2_fg.png": url(i_face2_fg_png),
  "face3.jpg": url(i_face3_jpg),
  "face3_fg.png": url(i_face3_fg_png),
  "hound.jpg": url(i_hound_jpg),
  "hound_fg.png": url(i_hound_fg_png),
  "office.jpg": url(i_office_jpg),
  "office_fg.png": url(i_office_fg_png),
  "post.jpg": url(i_post_jpg),
  "post_fg.png": url(i_post_fg_png),
  "quill.jpg": url(i_quill_jpg),
  "quill_fg.png": url(i_quill_fg_png),
  "stationery.jpg": url(i_stationery_jpg),
  "tea.jpg": url(i_tea_jpg),
  "waiting.jpg": url(i_waiting_jpg),
  "wc.jpg": url(i_wc_jpg),
  "wobbler.jpg": url(i_wobbler_jpg),
  "wobbler_fg.png": url(i_wobbler_fg_png),
};
