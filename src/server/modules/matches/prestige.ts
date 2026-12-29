export const CHAPTER_SIZE = 50;
export const stageNumber = (level: number) => (level - 1) % CHAPTER_SIZE + 1;
export const levelLabel = (level: number) =>
  (level > CHAPTER_SIZE ? "Prestij 1 · " : "") + "Level " + stageNumber(level);
