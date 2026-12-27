// Fichier généré par l'outil de préparation des dessins (ne pas modifier à la main).
// Repères de chaque dessin, en pixels d'affichage pour un cadre de 150 × 200 : taille, appui au sol,
// centre de la tête, main qui frappe. Les gros plans donnent le centre de la tête et l'œil d'où part l'éclair,
// en fractions de l'image.

import type { BdKey } from './types';

export interface PoseMeta { w: number; h: number; ax: number; head: [number, number]; hand?: [number, number] }
export interface FaceMeta { c: [number, number]; eye?: [number, number] }
export interface SpriteSet { poses: Record<string, PoseMeta>; faces: Record<string, FaceMeta> }

export const SPRITES: Record<BdKey | 'bide', SpriteSet> = {
  bulldozer: {
    poses: {
      garde: { w: 85.7, h: 178, ax: 40.3, head: [51.4, 23.1], hand: [70.2, 53.4] },
      jab: { w: 133.3, h: 155.7, ax: 56, head: [58.7, 20.2], hand: [124, 34.2] },
      elan: { w: 107.7, h: 154, ax: 53.8, head: [77.5, 26.2], hand: [39.8, 12.3] },
      touche: { w: 116.3, h: 163.3, ax: 48.9, head: [33.7, 18] },
      victoire: { w: 114.7, h: 199.7, ax: 57.3, head: [57.3, 39.9], hand: [11.5, 14] },
      dodo: { w: 84.3, h: 170.3, ax: 42.2, head: [52.3, 22.1] },
      ko: { w: 173.3, h: 60, ax: 86.7, head: [27.7, 22.8] },
      uppercut: { w: 99.7, h: 204.3, ax: 47.8, head: [41.9, 59.3], hand: [21.9, 12.3] },
      vol: { w: 167, h: 106.3, ax: 83.5, head: [26.7, 21.3] },
    },
    faces: {
      defi: { c: [0.51, 0.45], eye: [0.67, 0.43] },
      rage: { c: [0.5, 0.48] },
      panique: { c: [0.51, 0.46] },
      impact: { c: [0.52, 0.44] },
      sonne: { c: [0.51, 0.49] },
      rire: { c: [0.5, 0.44] },
      blase: { c: [0.5, 0.45] },
    }
  },
  tornado: {
    poses: {
      garde: { w: 92.7, h: 190, ax: 46.3, head: [52.8, 20.9], hand: [76, 60.8] },
      jab: { w: 148, h: 187.3, ax: 66.6, head: [62.2, 26.2], hand: [133.2, 41.2] },
      elan: { w: 125, h: 192.3, ax: 62.5, head: [70, 32.7], hand: [18.8, 19.2] },
      touche: { w: 130.3, h: 192.3, ax: 65.2, head: [62.6, 25] },
      victoire: { w: 128.3, h: 202, ax: 64.2, head: [64.2, 42.4], hand: [12.8, 16.2] },
      dodo: { w: 87.7, h: 178.7, ax: 45.6, head: [54.4, 23.2] },
      ko: { w: 168.7, h: 58, ax: 84.3, head: [23.6, 20.9] },
      uppercut: { w: 114.3, h: 223, ax: 45.7, head: [65.2, 69.1], hand: [37.7, 15.6] },
      vol: { w: 185.7, h: 99, ax: 92.8, head: [31.6, 32.7] },
    },
    faces: {
      defi: { c: [0.51, 0.44], eye: [0.71, 0.45] },
      rage: { c: [0.49, 0.47] },
      panique: { c: [0.49, 0.45] },
      impact: { c: [0.55, 0.47] },
      sonne: { c: [0.53, 0.47] },
      rire: { c: [0.5, 0.45] },
      blase: { c: [0.51, 0.44] },
    }
  },
  fusee: {
    poses: {
      garde: { w: 94.7, h: 184, ax: 44.5, head: [69.1, 23.9], hand: [83.3, 55.2] },
      jab: { w: 138, h: 173, ax: 63.5, head: [78.7, 22.5], hand: [127, 24.2] },
      elan: { w: 120.3, h: 187.7, ax: 60.2, head: [74.6, 50.7], hand: [30.1, 11.3] },
      touche: { w: 127.7, h: 175, ax: 51.1, head: [48.5, 21] },
      victoire: { w: 95.7, h: 195.7, ax: 47.8, head: [47.8, 43], hand: [6.7, 13.7] },
      dodo: { w: 69, h: 169.7, ax: 34.5, head: [46.9, 23.8] },
      ko: { w: 174.7, h: 46, ax: 87.3, head: [33.2, 17.5] },
      uppercut: { w: 87, h: 203.7, ax: 26.1, head: [31.3, 61.1], hand: [41.8, 12.2] },
      vol: { w: 150.7, h: 86.7, ax: 75.3, head: [19.6, 17.3] },
    },
    faces: {
      defi: { c: [0.55, 0.48], eye: [0.73, 0.44] },
      rage: { c: [0.54, 0.48] },
      panique: { c: [0.54, 0.44] },
      impact: { c: [0.6, 0.5] },
      sonne: { c: [0.55, 0.46] },
      rire: { c: [0.53, 0.4] },
      blase: { c: [0.53, 0.43] },
    }
  },
  reine: {
    poses: {
      garde: { w: 82.7, h: 184, ax: 41.3, head: [47.2, 30.5], hand: [70.5, 53.7] },
      jab: { w: 124.7, h: 164, ax: 53.8, head: [54.6, 30.4], hand: [111.9, 47.2] },
      elan: { w: 101.3, h: 159, ax: 50.6, head: [66.8, 30.4], hand: [40, 18.6] },
      touche: { w: 115, h: 161.3, ax: 48.3, head: [30.6, 19.8] },
      victoire: { w: 105.7, h: 194, ax: 52.4, head: [52.6, 34.7], hand: [12.6, 12.5] },
      dodo: { w: 78.7, h: 180.7, ax: 41.1, head: [50.4, 32.3] },
      ko: { w: 161.7, h: 68, ax: 80.9, head: [27, 27.3] },
      uppercut: { w: 93, h: 198.3, ax: 42.9, head: [36.6, 54.8], hand: [25.4, 14.7] },
      vol: { w: 155.7, h: 120.7, ax: 77.9, head: [29.8, 34.8] },
    },
    faces: {
      defi: { c: [0.56, 0.49], eye: [0.74, 0.53] },
      rage: { c: [0.55, 0.49] },
      panique: { c: [0.58, 0.47] },
      impact: { c: [0.50, 0.48] },
      sonne: { c: [0.55, 0.49] },
      rire: { c: [0.54, 0.47] },
      blase: { c: [0.64, 0.47] },
    }
  },
  comete: {
    poses: {
      garde: { w: 84, h: 183, ax: 41.7, head: [49.9, 22.7], hand: [72.1, 48.9] },
      jab: { w: 127, h: 163, ax: 53.1, head: [53, 22.9], hand: [112.7, 41] },
      elan: { w: 104, h: 156.7, ax: 51.9, head: [65.7, 22.2], hand: [40.7, 12.1] },
      touche: { w: 128.7, h: 163.3, ax: 54, head: [39.7, 18.2] },
      victoire: { w: 107.3, h: 199.7, ax: 53.6, head: [53.9, 36.2], hand: [11.9, 12.2] },
      dodo: { w: 73, h: 178.3, ax: 38.2, head: [49, 22.3] },
      ko: { w: 167.7, h: 62.7, ax: 83.8, head: [27.4, 20.4] },
      uppercut: { w: 103.7, h: 204.7, ax: 51.8, head: [43.6, 56.8], hand: [34.2, 15.1] },
      vol: { w: 161.3, h: 130.3, ax: 80.6, head: [30.8, 40.4] },
    },
    faces: {
      defi: { c: [0.60, 0.44], eye: [0.77, 0.45] },
      rage: { c: [0.57, 0.46] },
      panique: { c: [0.58, 0.41] },
      impact: { c: [0.53, 0.45] },
      sonne: { c: [0.55, 0.46] },
      rire: { c: [0.50, 0.39] },
      blase: { c: [0.63, 0.44] },
    }
  },
  groove: {
    poses: {
      garde: { w: 91, h: 187, ax: 45.4, head: [54.2, 30.4], hand: [77.6, 50.3] },
      jab: { w: 128, h: 166.3, ax: 54.6, head: [55.5, 30.6], hand: [114.9, 45.5] },
      elan: { w: 103.3, h: 158.3, ax: 51.7, head: [69.2, 28.2], hand: [40.8, 13.6] },
      touche: { w: 111.7, h: 173.3, ax: 46.9, head: [27, 24.3] },
      victoire: { w: 108.7, h: 200.3, ax: 54.2, head: [54.5, 38.5], hand: [12.5, 12.5] },
      dodo: { w: 81, h: 177.3, ax: 42.1, head: [52.8, 30.4] },
      ko: { w: 167.7, h: 64, ax: 83.8, head: [29.2, 22.7] },
      uppercut: { w: 95.3, h: 205, ax: 44.3, head: [39, 56.2], hand: [26.2, 14.9] },
      vol: { w: 161, h: 113.7, ax: 80.6, head: [31, 27.8] },
    },
    faces: {
      defi: { c: [0.56, 0.45], eye: [0.76, 0.45] },
      rage: { c: [0.55, 0.45] },
      panique: { c: [0.58, 0.43] },
      impact: { c: [0.44, 0.43] },
      sonne: { c: [0.54, 0.54] },
      rire: { c: [0.53, 0.48] },
      blase: { c: [0.53, 0.52] },
    }
  },
  mamie: {
    poses: {
      garde: { w: 78, h: 170, ax: 38.6, head: [46, 21.2], hand: [66.8, 47.4] },
      jab: { w: 119, h: 150.3, ax: 50.5, head: [52.1, 21.5], hand: [105.8, 38.4] },
      elan: { w: 97, h: 144.3, ax: 48.4, head: [62, 20.8], hand: [38.1, 10.6] },
      touche: { w: 105, h: 153.3, ax: 44.1, head: [22.5, 16.2] },
      victoire: { w: 100.3, h: 186, ax: 50.1, head: [50.1, 33.4], hand: [11.7, 11.2] },
      dodo: { w: 75, h: 164.7, ax: 39.1, head: [48, 21.5] },
      ko: { w: 156.3, h: 61, ax: 78.1, head: [25.5, 22.3] },
      uppercut: { w: 89.3, h: 190, ax: 42.1, head: [34.6, 52], hand: [24.9, 14.3] },
      vol: { w: 149.7, h: 105.3, ax: 74.9, head: [28.7, 22.8] },
    },
    faces: {
      defi: { c: [0.56, 0.44], eye: [0.73, 0.46] },
      rage: { c: [0.53, 0.44] },
      panique: { c: [0.58, 0.43] },
      impact: { c: [0.41, 0.43] },
      sonne: { c: [0.53, 0.45] },
      rire: { c: [0.44, 0.41] },
      blase: { c: [0.59, 0.44] },
    }
  },
  capitaine: {
    poses: {
      garde: { w: 87, h: 190, ax: 42.4, head: [50.4, 24.8], hand: [72.5, 50.7] },
      jab: { w: 134.7, h: 167.3, ax: 57.8, head: [58.6, 26.2], hand: [120.5, 40.7] },
      elan: { w: 108.7, h: 162.7, ax: 54.1, head: [68.2, 25.4], hand: [41.9, 10.9] },
      touche: { w: 117.3, h: 177.3, ax: 49.3, head: [25.5, 22.2] },
      victoire: { w: 116, h: 209.7, ax: 57.8, head: [58.1, 40.1], hand: [14.4, 13] },
      dodo: { w: 84.7, h: 182, ax: 45.4, head: [54.9, 26.5] },
      ko: { w: 175, h: 62.7, ax: 87.5, head: [28.9, 20.2] },
      uppercut: { w: 100.7, h: 214.7, ax: 46.6, head: [39.5, 59.9], hand: [27.8, 15.4] },
      vol: { w: 169, h: 115, ax: 84.5, head: [33, 22.3] },
    },
    faces: {
      defi: { c: [0.55, 0.46], eye: [0.79, 0.42] },
      rage: { c: [0.53, 0.47] },
      panique: { c: [0.58, 0.47] },
      impact: { c: [0.38, 0.45] },
      sonne: { c: [0.52, 0.51] },
      rire: { c: [0.42, 0.46] },
      blase: { c: [0.59, 0.50] },
    }
  },
  geek: {
    poses: {
      garde: { w: 84.7, h: 192, ax: 40.1, head: [48.6, 29.4], hand: [72.4, 52.5] },
      jab: { w: 129.3, h: 169, ax: 54, head: [54.2, 28.5], hand: [115.1, 43.3] },
      elan: { w: 105.7, h: 161.7, ax: 52.8, head: [68.2, 26.4], hand: [41, 12.6] },
      touche: { w: 113.7, h: 175.7, ax: 47.7, head: [28.2, 25.6] },
      victoire: { w: 108.7, h: 203.3, ax: 54.2, head: [54.3, 38.5], hand: [11.7, 12.2] },
      dodo: { w: 82, h: 180.7, ax: 42.7, head: [53.4, 28] },
      ko: { w: 170.3, h: 64.3, ax: 85.2, head: [28.4, 23] },
      uppercut: { w: 97, h: 207.7, ax: 44.4, head: [37.7, 57.5], hand: [26.5, 13.9] },
      vol: { w: 163.7, h: 112.7, ax: 81.8, head: [30.9, 25.2] },
    },
    faces: {
      defi: { c: [0.43, 0.49], eye: [0.73, 0.49] },
      rage: { c: [0.55, 0.48] },
      panique: { c: [0.54, 0.47] },
      impact: { c: [0.46, 0.47] },
      sonne: { c: [0.54, 0.51] },
      rire: { c: [0.43, 0.46] },
      blase: { c: [0.53, 0.50] },
    }
  },
  sysadmin: {
    poses: {
      garde: { w: 87.3, h: 194, ax: 43.1, head: [47.7, 26.8], hand: [73.5, 52.8] },
      jab: { w: 136, h: 171.3, ax: 58.4, head: [56.5, 25.3], hand: [122, 43.1] },
      elan: { w: 110, h: 165.7, ax: 54.7, head: [69.9, 24.6], hand: [42.7, 12.1] },
      touche: { w: 118.7, h: 182.7, ax: 49.9, head: [28.8, 29.2] },
      victoire: { w: 117.3, h: 212, ax: 58.4, head: [58.3, 39.7], hand: [14.7, 13.5] },
      dodo: { w: 87, h: 185, ax: 45.9, head: [54.2, 25.5] },
      ko: { w: 177.3, h: 65, ax: 88.7, head: [31.6, 24.5] },
      uppercut: { w: 101.7, h: 217, ax: 47.2, head: [39.8, 62.4], hand: [28.3, 15.9] },
      vol: { w: 171.3, h: 118.7, ax: 85.6, head: [33.3, 24.4] },
    },
    faces: {
      defi: { c: [0.52, 0.47], eye: [0.74, 0.46] },
      rage: { c: [0.54, 0.47] },
      panique: { c: [0.57, 0.46] },
      impact: { c: [0.38, 0.47] },
      sonne: { c: [0.52, 0.50] },
      rire: { c: [0.44, 0.45] },
      blase: { c: [0.54, 0.49] },
    }
  },
  lionne: {
    poses: {
      garde: { w: 86.7, h: 186, ax: 40.7, head: [49.2, 27], hand: [76.2, 50] },
      jab: { w: 127.7, h: 168.3, ax: 54.1, head: [55.8, 30.1], hand: [114, 47.7] },
      elan: { w: 103, h: 166.3, ax: 51.5, head: [65.6, 33.8], hand: [41, 22.2] },
      touche: { w: 126.7, h: 169, ax: 53.1, head: [43.3, 21.7] },
      victoire: { w: 109.3, h: 199, ax: 54.5, head: [54.6, 35.7], hand: [13.4, 11.5] },
      dodo: { w: 81.7, h: 183, ax: 42.6, head: [53, 29.3] },
      ko: { w: 181.3, h: 70.7, ax: 90.7, head: [42.6, 25.9] },
      uppercut: { w: 107, h: 203.7, ax: 55.6, head: [49.4, 56.5], hand: [37.8, 12.6] },
      vol: { w: 159.7, h: 125.3, ax: 79.8, head: [30.7, 36.5] },
    },
    faces: {
      defi: { c: [0.57, 0.45], eye: [0.76, 0.38] },
      rage: { c: [0.57, 0.47] },
      panique: { c: [0.60, 0.41] },
      impact: { c: [0.49, 0.41] },
      sonne: { c: [0.55, 0.46] },
      rire: { c: [0.51, 0.43] },
      blase: { c: [0.65, 0.46] },
    }
  },
  maestro: {
    poses: {
      garde: { w: 81.7, h: 181, ax: 40.3, head: [44.9, 27.5], hand: [68.5, 49.7] },
      jab: { w: 127.3, h: 160.3, ax: 54.9, head: [54.1, 27.3], hand: [114.3, 40.7] },
      elan: { w: 103, h: 154.3, ax: 51.2, head: [65.5, 26], hand: [39.7, 11.3] },
      touche: { w: 111, h: 167.7, ax: 46.6, head: [25.6, 24.4] },
      victoire: { w: 110, h: 198, ax: 54.9, head: [55, 40], hand: [13.9, 12.7] },
      dodo: { w: 81.7, h: 173.7, ax: 43.1, head: [50.7, 28.6] },
      ko: { w: 165.7, h: 61, ax: 82.9, head: [27.3, 21.8] },
      uppercut: { w: 95, h: 202.3, ax: 43.9, head: [37.9, 56.3], hand: [26, 15] },
      vol: { w: 159.3, h: 111, ax: 79.6, head: [30.5, 27.1] },
    },
    faces: {
      defi: { c: [0.53, 0.49], eye: [0.76, 0.50] },
      rage: { c: [0.54, 0.48] },
      panique: { c: [0.57, 0.47] },
      impact: { c: [0.41, 0.48] },
      sonne: { c: [0.52, 0.52] },
      rire: { c: [0.47, 0.46] },
      blase: { c: [0.58, 0.50] },
    }
  },
  papy: {
    poses: {
      garde: { w: 83.3, h: 180, ax: 41.4, head: [49.2, 18.4], hand: [72.1, 45.9] },
      jab: { w: 129.7, h: 158.3, ax: 55.1, head: [56.1, 18.4], hand: [115.1, 35.9] },
      elan: { w: 104.3, h: 156, ax: 52, head: [66.4, 22.8], hand: [40.4, 10.1] },
      touche: { w: 113.3, h: 165, ax: 47.6, head: [26.5, 18.4] },
      victoire: { w: 110.3, h: 202, ax: 54.5, head: [54.8, 37], hand: [13, 13] },
      dodo: { w: 81, h: 171.7, ax: 42.2, head: [51.8, 17.6] },
      ko: { w: 169, h: 61.7, ax: 84.6, head: [25.2, 20] },
      uppercut: { w: 97.3, h: 206.3, ax: 45, head: [38.9, 55.2], hand: [26.9, 15.1] },
      vol: { w: 162.3, h: 107.7, ax: 81.1, head: [28.5, 16.7] },
    },
    faces: {
      defi: { c: [0.56, 0.37], eye: [0.74, 0.37] },
      rage: { c: [0.53, 0.40] },
      panique: { c: [0.58, 0.40] },
      impact: { c: [0.40, 0.38] },
      sonne: { c: [0.53, 0.47] },
      rire: { c: [0.45, 0.38] },
      blase: { c: [0.57, 0.41] },
    }
  },
  bide: {
    poses: {
      garde: { w: 118.3, h: 204, ax: 59.2, head: [74.5, 26.5], hand: [94.7, 69.4] },
      bide: { w: 144.7, h: 202.7, ax: 72.3, head: [75.2, 26.3], hand: [115.7, 111.5] },
      victoire: { w: 146, h: 222, ax: 73, head: [75.9, 40], hand: [17.5, 13.3] },
      touche: { w: 144.3, h: 185.7, ax: 60.6, head: [63.5, 18.6] },
      vol: { w: 230, h: 120.7, ax: 115, head: [29.9, 43.4] },
      ko: { w: 235.3, h: 88, ax: 117.7, head: [47.1, 24.6] },
    },
    faces: {
      defi: { c: [0.5, 0.47], eye: [0.68, 0.42] },
      panique: { c: [0.52, 0.45] },
      impact: { c: [0.52, 0.45] },
      sonne: { c: [0.5, 0.5] },
      rire: { c: [0.5, 0.42] },
      blase: { c: [0.5, 0.44] },
    }
  }
};
