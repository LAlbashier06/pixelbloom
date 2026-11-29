import type { Bouquet } from "./types";

export interface Template {
  id: string;
  name: string;
  blurb: string;
  bouquet: Bouquet;
}

const note = { to: "", from: "", message: "" };

export const TEMPLATES: Template[] = [
  {
    id: "dangwa-single",
    name: "Dangwa Single",
    blurb: "One red rose, baby's breath, kraft paper. The 2 a.m. classic.",
    bouquet: { style: "pixel", presentation: "bouquet", size: "single", stems: ["rose"], fillers: ["breath"], wrapId: "kraft", vaseId: "bud", note },
  },
  {
    id: "sampaguita-promise",
    name: "Sampaguita Promise",
    blurb: "Jasmine and a rare orchid for a promise worth keeping.",
    bouquet: { style: "minimalist", presentation: "bouquet", size: "double", stems: ["sampaguita", "waling"], fillers: ["eucalyptus"], wrapId: "newsprint", vaseId: "bud", note },
  },
  {
    id: "sunny-triple",
    name: "Sunny Triple",
    blurb: "Two sunflowers and a tulip. Instant good mood.",
    bouquet: { style: "creative", presentation: "bouquet", size: "triple", stems: ["sunflower", "tulip", "sunflower"], fillers: ["fern"], wrapId: "kraft", vaseId: "jar", note },
  },
  {
    id: "soft-apology",
    name: "Soft Apology",
    blurb: "Peony, gerbera, and tulip in tissue. Says sorry gently.",
    bouquet: { style: "aesthetic", presentation: "bouquet", size: "triple", stems: ["gerbera", "peony", "tulip"], fillers: ["breath"], wrapId: "tissue", vaseId: "jar", note },
  },
  {
    id: "lolas-windowsill",
    name: "Lola's Windowsill",
    blurb: "Carnations, lily, gumamela, and sampaguita in a clay palayok.",
    bouquet: { style: "unique", presentation: "vase", size: "full", stems: ["carnation", "lily", "gumamela", "sampaguita", "carnation"], fillers: ["fern", "statice"], wrapId: "kraft", vaseId: "palayok", note },
  },
  {
    id: "toga-day",
    name: "Toga Day",
    blurb: "A full graduation bunch: sunflower, lily, rose, gerbera.",
    bouquet: { style: "pixel", presentation: "bouquet", size: "full", stems: ["sunflower", "lily", "rose", "gerbera", "sunflower", "tulip"], fillers: ["breath", "eucalyptus"], wrapId: "cello", vaseId: "jar", note },
  },
  {
    id: "midnight-orchids",
    name: "Midnight Orchids",
    blurb: "Waling-waling and lilies that glow and chime. For big moments.",
    bouquet: { style: "innovative", presentation: "vase", size: "full", stems: ["waling", "lily", "waling", "lily", "waling"], fillers: ["statice"], wrapId: "sage", vaseId: "bud", note },
  },
];
