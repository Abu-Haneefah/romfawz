export const masjidViewpoints = [
  { label: "The Kaaba courtyard", detail: "Start at courtyard level with a clear view toward the Kaaba." },
  { label: "The Mataf", detail: "Move around the open marble space surrounding the Kaaba." },
  { label: "The eastern arcade", detail: "Look across the courtyard toward the layered arcades." },
  { label: "The north arcade", detail: "See the colonnades from the opposite side of the courtyard." },
  { label: "The far courtyard", detail: "Take in the Kaaba and the scale of the surrounding mosque." },
  { label: "The western arcade", detail: "Turn toward the repeating arches and covered prayer spaces." },
  { label: "The outer approach", detail: "See the courtyard from beside the mosque's outer arcade." },
  { label: "The southern arcade", detail: "Finish the walk facing back across the central courtyard." },
] as const;

export const masjidWalkPath: readonly [number, number, number][] = [
  [0, 1.65, 8.8],
  [6.2, 1.65, 6.2],
  [8.8, 1.65, 0],
  [6.2, 1.65, -6.2],
  [0, 1.65, -8.8],
  [-6.2, 1.65, -6.2],
  [-8.8, 1.65, 0],
  [-6.2, 1.65, 6.2],
];
