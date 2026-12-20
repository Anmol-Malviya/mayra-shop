export type FabricCompositionItem = {
  material: string;
  percentage?: number;
};

export type FashionModel = {
  id: string;
  name: string;
  collectionName: string;
  imageUrl: string;
  thumbnailUrl?: string;
  displayOrder: number;
  isActive: boolean;
  isPublished?: boolean;
  foregroundDuration: number;
  transitionDuration: number;
  price?: number;
  currency?: string;
  description?: string;
  material?: string;
  fabricComposition?: FabricCompositionItem[];
  lining?: string;
  embroidery?: string;
  designDetails?: string[];
  careInstructions?: string[];
  createdAt?: Date | string;
  updatedAt?: Date | string;
};

export type VSlotPosition = {
  role:
    | "center"
    | "left-middle"
    | "right-middle"
    | "far-left"
    | "far-right"
    | "rear-center";
  leftPercent: number;
  bottomPercent: number;
  scale: number;
  depthZ: number;
  zIndex: number;
  shadowOpacity: number;
  blurPx: number;
};

/**
 * Compact 3-Model Clockwise Ring: Centre (0) -> Left (1) -> Right (2) -> Centre (0)
 */
export const THREE_MODEL_CLOCKWISE_SLOTS: VSlotPosition[] = [
  {
    role: "center",
    leftPercent: 50,
    bottomPercent: 6,
    scale: 1.0,
    depthZ: 0,
    zIndex: 30,
    shadowOpacity: 0.5,
    blurPx: 0,
  },
  {
    role: "left-middle",
    leftPercent: 36,
    bottomPercent: 13,
    scale: 0.86,
    depthZ: -70,
    zIndex: 20,
    shadowOpacity: 0.36,
    blurPx: 1.5,
  },
  {
    role: "right-middle",
    leftPercent: 64,
    bottomPercent: 13,
    scale: 0.86,
    depthZ: -70,
    zIndex: 20,
    shadowOpacity: 0.36,
    blurPx: 1.5,
  },
];

/**
 * Compact 4-Model Clockwise Ring:
 * Centre (0) -> Left Rear (1) -> Rear Centre (2) -> Right Rear (3) -> Centre (0)
 */
export const FOUR_MODEL_CLOCKWISE_SLOTS: VSlotPosition[] = [
  {
    role: "center",
    leftPercent: 50,
    bottomPercent: 6,
    scale: 1.0,
    depthZ: 0,
    zIndex: 30,
    shadowOpacity: 0.5,
    blurPx: 0,
  },
  {
    role: "left-middle",
    leftPercent: 34,
    bottomPercent: 13,
    scale: 0.84,
    depthZ: -75,
    zIndex: 20,
    shadowOpacity: 0.35,
    blurPx: 1.5,
  },
  {
    role: "rear-center",
    leftPercent: 50,
    bottomPercent: 21,
    scale: 0.72,
    depthZ: -150,
    zIndex: 10,
    shadowOpacity: 0.22,
    blurPx: 3.5,
  },
  {
    role: "right-middle",
    leftPercent: 66,
    bottomPercent: 13,
    scale: 0.84,
    depthZ: -75,
    zIndex: 20,
    shadowOpacity: 0.35,
    blurPx: 1.5,
  },
];

/**
 * Dynamically computes a compact, symmetrical V-shaped clockwise ring
 * for any active model count (1 to 10+).
 * As count increases, horizontal spacing tightens for controlled 5-15% overlap
 * while keeping the centre model largest (scale 1.0, z-30).
 */
export function computeVFormationSlots(count: number): VSlotPosition[] {
  if (count <= 0) return [];
  if (count === 1) {
    return [
      {
        role: "center",
        leftPercent: 50,
        bottomPercent: 6,
        scale: 1.0,
        depthZ: 0,
        zIndex: 30,
        shadowOpacity: 0.5,
        blurPx: 0,
      },
    ];
  }
  if (count === 2) {
    return [
      {
        role: "center",
        leftPercent: 42,
        bottomPercent: 6,
        scale: 0.96,
        depthZ: 0,
        zIndex: 30,
        shadowOpacity: 0.46,
        blurPx: 0,
      },
      {
        role: "right-middle",
        leftPercent: 58,
        bottomPercent: 10,
        scale: 0.92,
        depthZ: -40,
        zIndex: 20,
        shadowOpacity: 0.4,
        blurPx: 1.5,
      },
    ];
  }
  if (count === 3) return THREE_MODEL_CLOCKWISE_SLOTS;
  if (count === 4) return FOUR_MODEL_CLOCKWISE_SLOTS;
  if (count === 5) return FIVE_MODEL_CLOCKWISE_SLOTS;

  // 6 to 10+ models: adaptive compact V-shaped ring
  const capped = Math.min(count, 10);
  const center: VSlotPosition = {
    role: "center",
    leftPercent: 50,
    bottomPercent: 6,
    scale: 1.0,
    depthZ: 0,
    zIndex: 30,
    shadowOpacity: 0.5,
    blurPx: 0,
  };

  const remaining = capped - 1;
  const leftCount = Math.ceil(remaining / 2);
  const rightCount = Math.floor(remaining / 2);
  const maxOffset = 33; // keeps outer models inside 17%..83% doorway

  const leftSlots: VSlotPosition[] = [];
  for (let i = 1; i <= leftCount; i++) {
    const ratio = i / leftCount;
    leftSlots.push({
      role: i === leftCount ? "far-left" : "left-middle",
      leftPercent: Number((50 - maxOffset * ratio).toFixed(1)),
      bottomPercent: Number((6 + 15 * ratio).toFixed(1)),
      scale: Number((0.9 - 0.2 * ratio).toFixed(2)),
      depthZ: Math.round(-155 * ratio),
      zIndex: Math.max(10, 26 - Math.round(16 * ratio)),
      shadowOpacity: Number((0.42 - 0.2 * ratio).toFixed(2)),
      blurPx: Number((1.5 + 5.5 * ratio).toFixed(1)),
    });
  }

  const rightSlots: VSlotPosition[] = [];
  for (let i = rightCount; i >= 1; i--) {
    const ratio = i / Math.max(1, rightCount);
    rightSlots.push({
      role: i === rightCount ? "far-right" : "right-middle",
      leftPercent: Number((50 + maxOffset * ratio).toFixed(1)),
      bottomPercent: Number((6 + 15 * ratio).toFixed(1)),
      scale: Number((0.9 - 0.2 * ratio).toFixed(2)),
      depthZ: Math.round(-155 * ratio),
      zIndex: Math.max(10, 26 - Math.round(16 * ratio)),
      shadowOpacity: Number((0.42 - 0.2 * ratio).toFixed(2)),
      blurPx: Number((1.5 + 5.5 * ratio).toFixed(1)),
    });
  }

  return [center, ...leftSlots, ...rightSlots];
}
export const FIVE_MODEL_CLOCKWISE_SLOTS: VSlotPosition[] = [
  {
    role: "center",
    leftPercent: 50,
    bottomPercent: 6,
    scale: 1.0,
    depthZ: 0,
    zIndex: 30,
    shadowOpacity: 0.5,
    blurPx: 0,
  },
  {
    role: "left-middle",
    leftPercent: 34,
    bottomPercent: 13,
    scale: 0.86,
    depthZ: -70,
    zIndex: 20,
    shadowOpacity: 0.36,
    blurPx: 1.5,
  },
  {
    role: "far-left",
    leftPercent: 19,
    bottomPercent: 20,
    scale: 0.74,
    depthZ: -145,
    zIndex: 10,
    shadowOpacity: 0.24,
    blurPx: 3.5,
  },
  {
    role: "far-right",
    leftPercent: 81,
    bottomPercent: 20,
    scale: 0.74,
    depthZ: -145,
    zIndex: 10,
    shadowOpacity: 0.24,
    blurPx: 3.5,
  },
  {
    role: "right-middle",
    leftPercent: 66,
    bottomPercent: 13,
    scale: 0.86,
    depthZ: -70,
    zIndex: 20,
    shadowOpacity: 0.36,
    blurPx: 1.5,
  },
];
