// An impression records a completed action, never a location, a target label or a prompt.
export const stamps = {
  boat: ['island', '离岸', '木栈道轻轻晃了一下。\n小船解开了缆绳。'],
  beacon: ['island', '塔顶的风', '站到灯塔上才发现，\n来时的小路那么弯。'],
  easel: ['island', '未干的海蓝', '翻过一张画，\n海还在画架后面。'],
  bottle: ['island', '潮水来信', '瓶口有一点盐。\n信是上个月寄出的。'],
  shell: ['island', '掌心的白石', '掀开扇贝，里面藏着\n一颗晒暖的小石头。'],
  skip: ['island', '海面上的点点', '石片已经沉下去了，\n最初那圈水纹还在变大。'],

  snowman: ['station', '绒线帽', '给雪人围好围巾，\n帽子还歪向一边。'],
  star: ['station', '北站台的星', '星灯亮起，山口的天\n好像又近了一些。'],
  letter: ['station', '林间邮戳', '拆开信封时，树梢的雪\n簌簌地落了下来。'],
  roast: ['station', '炉边的甜香', '把炭火拨松一点，\n等红薯慢慢烤熟。'],
  cones: ['station', '并肩的松果', '倒木上的雪盖得很厚。\n底下的两颗松果挨得很近。'],
  mist: ['station', '雾上的画', '在玻璃上画了一扇小窗，\n雪正好落在里面。'],

  koi: ['courtyard', '一池锦鲤', '最后一粒鱼食落下，\n桥的倒影也跟着游走了。'],
  wheel: ['courtyard', '一筒流水', '开闸后，最先满起来的竹筒\n把水送到了高处。'],
  swing: ['courtyard', '枫下秋千', '荡到最高处的时候，\n脚尖碰到了一片红叶。'],
  maple: ['courtyard', '昨夜的雨', '指尖碰了碰水面，\n一片枫叶让开了路。'],
  mushrooms: ['courtyard', '叶下三朵', '把落叶轻轻扬起来。\n三把小伞，一大两小。'],
  sweep: ['courtyard', '扫过的秋天', '才把石板扫干净，\n就想一脚踢散它们。'],

  seeds: ['highland', '白色小伞', '吹了一口气，剩下的路\n就交给风了。'],
  kite: ['highland', '借一阵风', '手里的线紧了紧，\n纸鸢越过了山脊。'],
  pinwheel: ['highland', '纸风车', '最远的那一朵，\n过了一会儿才转起来。'],
  marimba: ['highland', '山间七音', '木槌落下，最后一声\n在草叶间多停了一会儿。'],
  plume: ['highland', '银穗', '拨了一下芒草，\n整片山坡依次点头。'],
  bubbles: ['highland', '一小片彩虹', '吹出一颗圆圆的天，\n摇摇晃晃，飞回天上。'],
} as const

export type Stamp = keyof typeof stamps
export const stampIds = Object.keys(stamps) as Stamp[]

// One small record per stamp. Simultaneous walks in different tabs cannot overwrite each other.
export class Journal {
  readonly dates = new Map<Stamp, number>()
  temporary = false

  constructor(private readonly storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => window.localStorage) {
    this.refresh()
  }

  private key(id: Stamp) {
    return 'margin.stamp.v1.' + id
  }

  private read(id: Stamp) {
    if (this.dates.has(id)) return
    try {
      const date = Number(this.storage().getItem(this.key(id)))
      if (Number.isSafeInteger(date) && date > 0 && date <= 8.64e15) this.dates.set(id, date)
    } catch {
      this.temporary = true
    }
  }

  refresh() {
    for (const id of stampIds) this.read(id)
  }

  record(id: Stamp) {
    this.read(id)
    if (this.dates.has(id)) return false

    const date = Date.now()
    this.dates.set(id, date)
    try {
      this.storage().setItem(this.key(id), String(date))
    } catch {
      // Keep collecting even with blocked storage or a full quota.
      this.temporary = true
    }
    return true
  }
}
