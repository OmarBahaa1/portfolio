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

// ---------------------------------------------------------------------------
// Stations: one per chamber. The craft docks at `dockZ` (the camera's hold
// point), and holds a radar lock while it is inside the station's hold zone
// (the stretch of Z the camera covers while a chamber's folios are read; see
// cameraZ in ./mission). Everything here is pure, so the HUD and the 3D world
// agree on locks without talking to each other.
// ---------------------------------------------------------------------------
export const HOLD_DEPTH = SPACING * 0.2;

export const dockZ = (i: number) => chamberZ(i) + VIEW;

/** The station whose hold zone contains z, or -1 while in transit. */
export const stationAt = (z: number) =>
  SECTORS.findIndex((_, i) => z <= dockZ(i) + 2 && z >= dockZ(i) - HOLD_DEPTH);

/** The next station ahead of z (toward -Z), or -1 past the last dock. */
export const nextStation = (z: number) => SECTORS.findIndex((_, i) => dockZ(i) < z - 0.5);
