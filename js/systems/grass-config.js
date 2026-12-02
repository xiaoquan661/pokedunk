/** systems/grass-config.js —— 训练草地数值（S16 定案） */
export const GRASS_SLOTS = 3;
export const GRASS_RATE = 2;                            // 经验 / 分钟
export const GRASS_CAP_MS = 2 * 24 * 60 * 60 * 1000;    // S134：最多累计 2 天，避免离线无限挂机
