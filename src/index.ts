export const PET_SIZE_MIN = 48;
export const PET_SIZE_MAX = 72;
export const PET_SIZE_DEFAULT = 72;
export const PET_EDGE_INSET = 16;
export const PET_BOTTOM_CLEARANCE = 96;
export const PET_DRAG_THRESHOLD = 4;

export type PetSpec = {
  face: string;
  title?: string;
  size?: number;
};

export type PetOrigin = { x: number; y: number };

export type PetMood = "idle" | "thinking";

export const clampPetSize = (size: number): number => {
  if (!Number.isFinite(size)) return PET_SIZE_DEFAULT;
  const rounded = Math.round(size);
  if (rounded < PET_SIZE_MIN) return PET_SIZE_MIN;
  if (rounded > PET_SIZE_MAX) return PET_SIZE_MAX;
  return rounded;
};

export const petMood = (busy: boolean): PetMood => (busy ? "thinking" : "idle");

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
