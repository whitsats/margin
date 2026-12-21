import * as T from 'three'
import { mix, random, smooth, type XYZ } from './shapes'

/** Seamless stone wash. Mipmaps keep the fine mineral flecks stable along receding steps. */
function mineralWash(strength = 1) {
  const n = 128
  const rand = random(812)
  const noise = Float32Array.from({ length: n * n }, rand)
  const rgba = new Uint8Array(n * n * 4)
  function field(x: number, y: number, stride: number) {
    const i = Math.floor(x / stride),
      j = Math.floor(y / stride)
    const u = smooth(0, stride, x % stride),
      v = smooth(0, stride, y % stride)
    const at = (dx: number, dy: number) => noise[(((j + dy) * stride) % n) * n + (((i + dx) * stride) % n)]
    return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v)
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x
      const grain = noise[i]
      const veins = 0.45 * field(x, y, 32) + 0.3 * field(x, y, 8) + 0.25 * field(x, y, 4)
      const lichen = smooth(0.63, 0.78, veins + 0.18 * (grain - 0.5))
      const value = Math.min(255, 157 + 74 * veins + 24 * grain + (grain > 0.975 ? 24 : 0))
      const tint = (channel: number) => mix(255, value - channel * lichen, strength)
      rgba.set([tint(39), tint(21), tint(76), 255], i * 4)
    }
  }
  const map = new T.DataTexture(rgba, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

// Bake a contact shadow into the metre-spaced terrain grid before its first upload.
export function shadeFoot(g: T.PlaneGeometry, x: number, z: number, radius: number, strength = 0.45) {
  const edge = g.parameters.width / 2
  const colors = g.attributes.color
  for (let j = Math.max(-edge, Math.ceil(z - radius)); j <= Math.min(edge, z + radius); j++) {
    for (let i = Math.max(-edge, Math.ceil(x - radius)); i <= Math.min(edge, x + radius); i++) {
      const k = (j + edge) * (2 * edge + 1) + i + edge
      const factor = 1 - strength * smooth(radius, 0, Math.hypot(i - x, j - z))
      colors.setXYZ(k, colors.getX(k) * factor, colors.getY(k) * factor, colors.getZ(k) * factor)
    }
  }
}

/** A single indexed mesh per trail. Shared perimeter rings let light roll across each rounded lip. */
export class WornFlagstones {
  private positions: number[] = []
  private colors: number[] = []
  private uv: number[] = []
  private indices: number[] = []

  add(center: XYZ, corners: XYZ[], color: number, ground: (x: number, z: number) => number) {
    const start = this.positions.length / 3
    const base = new T.Color(color)
    const vertex = (x: number, y: number, z: number, shade: number) => {
      this.positions.push(x, y, z)
      this.colors.push(base.r * shade, base.g * shade, base.b * shade)
      this.uv.push(x + 0.55 * y, z - 0.72 * y)
    }
    vertex(center[0], center[1] + 0.006, center[2], 1.31)
    const count = 2 * corners.length
    for (let i = 0; i < count; i++) {
      const k = Math.floor(i / 2)
      const a = corners[k],
        b = corners[(k + 1) % corners.length]
      const t = i % 2 === 0 ? 0.12 : 0.88
      const x = mix(a[0], b[0], t),
        y = mix(a[1], b[1], t),
        z = mix(a[2], b[2], t)
      const dx = center[0] - x,
        dz = center[2] - z
      const wear = (0.032 + 0.009 * Math.cos(19 * x + 11 * z)) / Math.hypot(dx, dz)
      const foot = ground(x, z)
      vertex(x + dx * wear, mix(y, center[1], wear), z + dz * wear, 1.22)
      vertex(x + dx * wear * 0.24, y - 0.009, z + dz * wear * 0.24, 1.21)
      vertex(x, y - 0.023, z, 0.92)
      vertex(x, foot - 0.025, z, 0.43)
      vertex(x, foot - 0.3, z, 0.28)
      const u = start + 1 + 5 * i,
        v = start + 1 + 5 * ((i + 1) % count)
      this.indices.push(start, u, v)
      for (let j = 0; j < 4; j++) {
        const p = u + j,
          q = v + j
        this.indices.push(p, p + 1, q, q, p + 1, q + 1)
      }
    }
  }

  build(scene: T.Scene) {
    if (!this.indices.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    const stone = new T.MeshLambertMaterial({ vertexColors: true, map: mineralWash() })
    // Thin, irregular patina below the worn bevel. The old projected UVs
    // keep the grain continuous across the top and sides of each stone.
    stone.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float lip;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        lip=1.-smoothstep(.58,.985,normal.y);
      `,
        )
      shader.fragmentShader =
        'varying float lip;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
        #include <map_fragment>
        float vein=texture2D(map,vMapUv*.27).r;
        vec3 speck=texture2D(map,vMapUv*2.12).rgb;
        float moss=smoothstep(.07,.23,(speck.g-speck.b)*1.6+.14*lip)*(.23+.77*lip);
        diffuseColor.rgb*=.92+.29*(vein-.66)+.49*(speck.g-.79);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.75,.4),moss*.78);
      `,
        )
    }
    const mesh = new T.Mesh(g, stone)
    mesh.name = 'worn-path'
    mesh.receiveShadow = true
    scene.add(mesh)
  }
}
