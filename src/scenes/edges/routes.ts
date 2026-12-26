import { Footpath } from '../../core/footpath'

export type Place = 'island' | 'station' | 'courtyard' | 'highland'
export const stops = ['wind', 'shelter', 'craft', 'stones'] as const
export type Stop = (typeof stops)[number]

// Final tangent points from the visitor towards the object. Keep the middle
// of each walk open, especially where a spruce or a boulder forces a turn.
export const routes: Record<Place, Record<Stop, Footpath>> = {
  island: {
    wind: new Footpath([
      [30, -1],
      [37, -1],
      [42, -3],
      [44, -3],
      [48, -6],
      [60, -3],
      [72, -3],
      [84, -5],
      [88, -7],
      [91, -4],
    ]),
    shelter: new Footpath([
      [15, -34],
      [14, -35],
      [21, -43],
      [33, -52],
      [40, -54],
    ]),
    craft: new Footpath([
      [15, 44],
      [27, 44],
      [39, 45],
      [48, 44],
    ]),
    stones: new Footpath([
      [34, -6],
      [40, -17],
      [46, -27],
    ]),
  },
  station: {
    wind: new Footpath([
      [-27, -9],
      [-33, -16],
      [-42, -21],
    ]),
    shelter: new Footpath([
      [25, -10],
      [26, -10],
      [34, -9],
      [38, -17],
      [39, -24],
      [43, -32],
    ]),
    craft: new Footpath([
      [-16, 19],
      [-17, 19],
      [-29, 25],
      [-41, 26],
      [-44, 27],
    ]),
    stones: new Footpath([
      [-8, 27],
      [-12, 37],
      [-15, 45],
      [-11, 55],
    ]),
  },
  courtyard: {
    wind: new Footpath([
      [23, -2],
      [24, -1],
      [27, 0],
      [38, -8],
      [47, -13],
      [56, -17],
    ]),
    shelter: new Footpath([
      [-16, -14],
      [-18, -20],
      [-30, -32],
      [-36, -35],
    ]),
    craft: new Footpath([
      [2, 13],
      [9, 17],
      [14, 18],
      [25, 26],
      [37, 35],
      [38, 35],
    ]),
    stones: new Footpath([
      [0, 27],
      [-7, 30],
      [-19, 41],
      [-21, 42],
    ]),
  },
  highland: {
    wind: new Footpath([
      [29, 11],
      [31, 7],
      [37, 5],
      [49, 10],
      [50, 11],
    ]),
    shelter: new Footpath([
      [-7, 15],
      [-18, 21],
      [-29, 26],
      [-32, 26],
    ]),
    craft: new Footpath([
      [-2, 29],
      [8, 41],
      [8, 45],
      [14, 55],
    ]),
    stones: new Footpath([
      [13, -13],
      [15, -17],
      [18, -18],
      [29, -17],
    ]),
  },
}

// Secondary groups of plants and stones break up long, empty slopes
// beyond the walks. Keep the rail bed, balloon deck and sea arch clear.
export const outskirts: Record<Place, [number, number][]> = {
  island: [
    [23, -55],
    [53, -48],
    [69, -27],
    [77, -7],
    [92, 12],
    [67, 24],
    [61, 43],
    [30, 55],
    [1, 54],
    [-13, 42],
    [28, 12],
  ],
  station: [
    [-15, -47],
    [-27, -56],
    [-48, -40],
    [-56, -6],
    [-48, 14],
    [-36, 45],
    [-21, 54],
    [20, 51],
    [46, 37],
    [54, 9],
    [48, -13],
    [25, -48],
  ],
  courtyard: [
    [-40, 28],
    [-49, 4],
    [-44, -17],
    [-26, -53],
    [2, -61],
    [28, -46],
    [42, -32],
    [45, 1],
    [33, 36],
    [8, 46],
    [-28, 29],
  ],
  highland: [
    [-39, -11],
    [-41, 5],
    [-26, 18],
    [-23, 37],
    [-9, 43],
    [16, 36],
    [30, 27],
    [38, 10],
    [33, -7],
    [15, -22],
  ],
}
