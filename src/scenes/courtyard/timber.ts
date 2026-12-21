import { oak, pine } from '../../core/model'
import { CraftModel } from '../../core/surface'

export const darkWood = 0x4d3227
export const cedar = 0x7c4e36
export const vermilion = 0xb5442d
export const stone = 0x84837c
export const stoneLight = 0x9f9d93
export const straw = 0xc4ad74

const timbers = new Set([darkWood, cedar, vermilion, oak, pine, 0x8c5b40, 0x9b6b48, 0x8f6140])

export class GardenModel extends CraftModel {
  constructor() {
    super({ woods: timbers, stones: new Set([stone, stoneLight]), weaves: new Set([straw]) })
  }
}
