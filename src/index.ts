export const PET_SIZE_MIN = 48;
export const PET_SIZE_MAX = 72;
export const PET_SIZE_DEFAULT = 72;
export const PET_TITLE_MAX = 60;
export const PET_EDGE_INSET = 16;
export const PET_BOTTOM_CLEARANCE = 96;
export const PET_DRAG_THRESHOLD = 4;
export const PET_RAM_MAX = 8 * 1024 * 1024;

export type PetSpec = {
  face: string;
  title?: string;
  size?: number;
};

export type PetOrigin = { x: number; y: number };

export type PetMood = "idle" | "thinking";

const FACE = /^(?:[a-zA-Z0-9][a-zA-Z0-9._/-]*)\.(?:svg|png)$/i;

export const clampPetSize = (size: number): number => {
  if (!Number.isFinite(size)) return PET_SIZE_DEFAULT;
  const rounded = Math.round(size);
  if (rounded < PET_SIZE_MIN) return PET_SIZE_MIN;
  if (rounded > PET_SIZE_MAX) return PET_SIZE_MAX;
  return rounded;
};

export const petMood = (busy: boolean): PetMood => (busy ? "thinking" : "idle");

export const readPetContribution = (value: unknown): PetSpec | null => {
  if (!value || typeof value !== "object") return null;
  const record = value as { face?: unknown; title?: unknown; size?: unknown };
  if (typeof record.face !== "string" || !FACE.test(record.face) || record.face.includes("..")) return null;
  const spec: PetSpec = { face: record.face };
  if (record.title !== undefined) {
    if (typeof record.title !== "string") return null;
    const title = record.title.trim();
    if (title.length < 1 || title.length > PET_TITLE_MAX) return null;
    spec.title = title;
  }
  if (record.size !== undefined) {
    if (typeof record.size !== "number" || !Number.isInteger(record.size)) return null;
    if (record.size < PET_SIZE_MIN || record.size > PET_SIZE_MAX) return null;
    spec.size = record.size;
  }
  return spec;
};

export const clampPetOrigin = (
  origin: PetOrigin,
  width: number,
  height: number,
  size: number,
): PetOrigin => {
  const maxX = width > size ? width - size : 0;
  const maxY = height > size ? height - size : 0;
  if (origin.x < 0) origin.x = 0;
  else if (origin.x > maxX) origin.x = maxX;
  if (origin.y < 0) origin.y = 0;
  else if (origin.y > maxY) origin.y = maxY;
  return origin;
};

export const defaultPetOrigin = (
  origin: PetOrigin,
  width: number,
  height: number,
  size: number,
  index: number,
  rtl: boolean,
): PetOrigin => {
  origin.x = rtl ? PET_EDGE_INSET : width - size - PET_EDGE_INSET;
  origin.y = height - size - PET_BOTTOM_CLEARANCE - index * (size + 8);
  return clampPetOrigin(origin, width, height, size);
};

export type PetLayer = {
  pets: readonly PetSpec[];
  panelOpen: boolean;
};

export type PetModalState = {
  open: boolean;
  panelOpen: boolean;
  pets: readonly PetSpec[];
};

export const visiblePets = (layer: PetLayer): readonly PetSpec[] => layer.pets;

export const PANEL_PROCESS = "panel";
export const PET_PROCESS = "pet";

export const petIsolated = (panelPid: number, petPid: number): boolean =>
  Number.isInteger(panelPid) &&
  Number.isInteger(petPid) &&
  panelPid > 0 &&
  petPid > 0 &&
  panelPid !== petPid;

export const petLaunch = (facePath: string, spec: PetSpec): readonly string[] => [
  "chamberpets-pet",
  facePath,
  String(clampPetSize(spec.size ?? PET_SIZE_DEFAULT)),
  spec.title ?? "Pet",
];

export const popOut = (state: PetModalState): PetModalState => ({
  open: true,
  panelOpen: false,
  pets: state.pets,
});

export const collapsePanel = (state: PetModalState): PetModalState => ({
  open: state.open,
  panelOpen: false,
  pets: state.pets,
});
