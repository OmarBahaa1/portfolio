// The five mission sectors, in page order. Each sector is a chamber in the 3D
// world, placed `SPACING` units further down the -Z axis than the last, and
// covers one or more folios on the page.

export type SectorKey = "scan" | "trajectory" | "fieldwork" | "architecture" | "uplink";

export type Sector = {
  id: string;          // "01"
  key: SectorKey;
  label: string;       // HUD waypoint name
  folios: string[];    // data-folio ids, first one marks where the sector starts
};

export const SECTORS: Sector[] = [
  { id: "01", key: "scan", label: "SCAN", folios: ["top"] },
  { id: "02", key: "trajectory", label: "TRAJECTORY", folios: ["trajectory"] },
  { id: "03", key: "fieldwork", label: "FIELD WORK", folios: ["work"] },
  { id: "04", key: "architecture", label: "ARCHITECTURE", folios: ["stack", "method", "recognition", "faq"] },
  { id: "05", key: "uplink", label: "UPLINK", folios: ["off-clock", "contact"] },
];

export const SPACING = 140;   // world units between chambers
export const VIEW = 40;       // camera hold distance in front of a chamber

export const chamberZ = (i: number) => -i * SPACING;

export const sectorOfFolio = (folio: string | undefined) =>
  folio ? SECTORS.findIndex((s) => s.folios.includes(folio)) : -1;
