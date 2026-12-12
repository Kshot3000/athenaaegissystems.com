import { mountPortrait } from "./portrait-view.mjs?v=1";
import { portraitStars } from "./portrait-stars.mjs?v=1";

const scene=document.querySelector(".gw-hero-art");
portraitStars(scene.parentElement,[
  ["Athena","./athena.html"],["Aegis","./aegis.html"],["App preview","./terminal-preview.html"],
  ["Editions","./editions.html"],["Pricing","#pricing"],["FAQ","#faq"]
],{"App preview":"Preview"}).hidden=false;
mountPortrait(scene);
