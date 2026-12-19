import { MeshBasicMaterial, PointLight, type Scene, type Vector3 } from 'three'
import { haloDots } from '../../core/halo'
import { Model } from '../../core/model'

export function fireEffects(scene: Scene, fire: Vector3, bulbs: Model, lights: number[]) {
  const lampHalo = haloDots([-8.742, 12.826, -0.93], 1.45, 0xffa239)
  const bulbMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const cableGlow = haloDots(lights, 1.07, 0xff9d39)
  const hearthLight = new PointLight(0xff913b, 3, 9)
  hearthLight.position.copy(fire).y += 0.353
  const hearthGlow = haloDots(fire.toArray(), 3.68, 0xff7120)
  bulbs.build(scene, false, bulbMaterial)
  scene.add(hearthLight, hearthGlow, lampHalo, cableGlow)

  const fireModel = new Model()
  for (let i = 0; i < 8; i++) {
    fireModel.at([0, 0, 0], (i * Math.PI) / 4, () => {
      const h = 0.497 + Math.sin(i * 7) * 0.132
      const radius = i % 2 ? 0.307 : 0.236
      fireModel.rod(i % 2 ? 0xff8327 : 0xffb334, [0, 0, radius], [0.013, h, radius - 0.122], 0.157, 0, 5)
      fireModel.rod(0xffde68, [0, -0.025, radius + 0.058], [0.027, 0.31, radius], 0.121, 0, 5)
    })
  }
  fireModel.rod(0xffc238, [0, 0, 0], [0.084, 0.901, -0.026], 0.29, 0)
  const flames = fireModel.build(scene, false, new MeshBasicMaterial({ vertexColors: true, toneMapped: false }))
  flames.position.copy(fire).y -= 0.192
  const verts = flames.geometry.getAttribute('position')
  const base = verts.array.slice()
  const sparks = haloDots(new Array(3 * 26).fill(0), 0.03, 0xffab44, false)
  sparks.position.copy(fire)
  sparks.frustumCulled = false
  const particles = sparks.geometry.getAttribute('position')
  scene.add(sparks)

  return (time: number, night: number, lit: boolean) => {
    flames.visible = sparks.visible = hearthGlow.visible = cableGlow.visible = lit
    bulbMaterial.color.setScalar(lit ? 1 + night * 0.27 : 0.245 - 0.153 * night)
    lampHalo.material.opacity = 0.31 + night * 0.55
    if (!lit) {
      hearthLight.intensity = 0
      return
    }
    const pulse = 1 + 0.11 * Math.sin(time * 11.53) + 0.076 * Math.sin(time * 17.18)
    cableGlow.material.opacity = 0.26 + night * 0.58
    hearthGlow.material.opacity = (0.37 + night * 0.47) * pulse
    hearthLight.intensity = (5.12 + 4.5 * night) * pulse
    for (let i = 0; i < verts.count; i++) {
      const x = base[i * 3],
        y = base[i * 3 + 1],
        z = base[i * 3 + 2]
      const phase = 7.92 * time + z * 14 - x * 16
      verts.setXYZ(
        i,
        x + y * 0.095 * Math.sin(phase),
        y * (pulse + 0.163 * Math.sin(phase + y)),
        z + y * 0.077 * Math.cos(phase),
      )
    }
    verts.needsUpdate = true
    for (let i = 0; i < particles.count; i++) {
      const t = (time * (0.56 + (i % 5) * 0.07) + i * 0.381) % 1
      particles.setXYZ(
        i,
        Math.cos(i * 9 + t * 4) * 0.276 + 0.33 * t * t,
        (0.91 + 0.23 * (i % 6)) * t,
        Math.sin(i * 17 + t * 3) * 0.31,
      )
    }
    particles.needsUpdate = true
  }
}
