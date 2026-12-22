import * as T from 'three'
import { createAtmosphere, type Triple } from '../../core/atmosphere'
import { shoreline, swellVertex, waterFragment, waveGrid } from './surf'

export function islandAtmosphere(scene: T.Scene) {
  const sky = createAtmosphere(scene, {
    times: ['晴朗午后', '金色黄昏', '微雾夜晚'],
    defaultIndex: 0,
    nightWeights: [0, 0.5, 1],
    zenith: [0x2d84b3, 0x575b9b, 0x101833],
    horizon: [0xfff1d1, 0xffb476, 0x697d96],
    cloudLight: [0xfff9e5, 0xffd092, 0x506587],
    cloudShade: [0xb3cdda, 0xc27878, 0x283452],
    daylight: [0xffeac2, 0xffab67, 0x90b9ff],
    ambient: [0xe1f5ff, 0xffd3b3, 0x95b0e2],
    ground: [0xffd9b0, 0xffd9b0, 0x5b78ba],
    fog: [0xb1dbe6, 0xfbb692, 0x526985],
    sunIntensity: [2.28, 2.74, 0.91],
    ambientIntensity: [1.82, 1.52, 0.88],
    fogDensity: [0.0081, 0.0095, 0.0148],
    directions: [
      new T.Vector3(-0.92, 0.86, 0.32),
      new T.Vector3(-0.85, 0.19, -0.52),
      new T.Vector3(-0.29, 0.5, -0.84),
    ],
  })

  const lagoonVals = [0x53bebb, 0x7698a3, 0x284b61].map((c) =>
    new T.Color(c).convertLinearToSRGB(),
  ) as Triple<T.Color>
  const offshoreVals = [0x1a7296, 0x435f83, 0x122947].map((c) =>
    new T.Color(c).convertLinearToSRGB(),
  ) as Triple<T.Color>
  const lagoon = new T.Color()
  const offshore = new T.Color()
  const wake = new T.Vector4(0, 0, 0, 0)

  function* addSea(stone: T.Material, moorings: T.Vector4[]) {
    const sea = new T.Mesh(
      waveGrid(),
      new T.ShaderMaterial({
        uniforms: {
          tex: { value: sky.tex },
          waves: { value: yield* shoreline(scene, stone) },
          wake: { value: wake },
          moorings: { value: moorings },
          sun: { value: sky.sunDir },
          moon: { value: sky.moonDir },
          horizon: { value: sky.horizon },
          offshore: { value: offshore },
          lagoon: { value: lagoon },
          time: sky.timeUniform,
          night: sky.nightUniform,
        },
        vertexShader: swellVertex,
        transparent: true,
        defines: { MOORING_COUNT: moorings.length },
        fragmentShader: waterFragment,
      }),
    )
    sea.name = 'coastal-waves'
    sea.renderOrder = -10
    scene.add(sea)
  }

  return {
    addSea,
    wake,
    cycle: sky.cycle,
    setTimeFlow: sky.setTimeFlow,
    update(dt: number, t: number, eye: T.Vector3) {
      const night = sky.update(dt, t, eye)
      const [a0, a1, a2] = sky.amount
      lagoon.setRGB(
        a0 * lagoonVals[0].r + a1 * lagoonVals[1].r + a2 * lagoonVals[2].r,
        a0 * lagoonVals[0].g + a1 * lagoonVals[1].g + a2 * lagoonVals[2].g,
        a0 * lagoonVals[0].b + a1 * lagoonVals[1].b + a2 * lagoonVals[2].b,
      )
      offshore.setRGB(
        a0 * offshoreVals[0].r + a1 * offshoreVals[1].r + a2 * offshoreVals[2].r,
        a0 * offshoreVals[0].g + a1 * offshoreVals[1].g + a2 * offshoreVals[2].g,
        a0 * offshoreVals[0].b + a1 * offshoreVals[1].b + a2 * offshoreVals[2].b,
      )
      return night
    },
  }
}
