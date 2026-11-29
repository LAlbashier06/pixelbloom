export type Daypart = "morning" | "golden" | "night";

export function daypartFor(d = new Date()): Daypart {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 5 && h < 15) return "morning";
  if (h >= 15 && h < 18.5) return "golden";
  return "night";
}

export const DAYPARTS: Record<Daypart, { label: string; wall: string; sky: string; beam: string; beamOpacity: number; particles: "dust" | "fireflies" }> = {
  morning: {
    label: "Morning sunbeams",
    wall: "linear-gradient(180deg,#efe3c8 0%,#e6d3ae 100%)",
    sky: "linear-gradient(180deg,#9fd3ea 0%,#d7eef2 60%,#f7efd2 100%)",
    beam: "rgba(255,246,214,0.75)",
    beamOpacity: 0.55,
    particles: "dust",
  },
  golden: {
    label: "Golden hour",
    wall: "linear-gradient(180deg,#e7b37f 0%,#cf8a5c 100%)",
    sky: "linear-gradient(180deg,#6d4b8d 0%,#e9785b 55%,#f7c46c 100%)",
    beam: "rgba(255,190,120,0.7)",
    beamOpacity: 0.45,
    particles: "dust",
  },
  night: {
    label: "Lamp-lit night",
    wall: "linear-gradient(180deg,#1c2436 0%,#141a28 100%)",
    sky: "linear-gradient(180deg,#070d22 0%,#14224a 100%)",
    beam: "rgba(255,210,150,0)",
    beamOpacity: 0,
    particles: "fireflies",
  },
};
