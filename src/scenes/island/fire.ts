import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  MeshBasicMaterial,
  PointLight,
  type Scene,
  type Vector3,
} from 'three'
import { haloDots } from '../../core/halo'
import { Model } from '../../core/model'
import { firewood } from './firewood'

// The tongues are volumes with anchored roots. Narrowing, twist and drift
// travel upwards at different speeds instead of moving the whole fire.
function flameBed(scene: Scene, fire: Vector3) {
  const position: number[] = [],
    wick: number[] = [],
    triangles: number[] = []
  const count = 17,
    rows = 23,
    sides = 16
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      r = i < 6 ? 0.114 : i < 12 ? 0.294 : 0.38
    const h = i < 6 ? 0.88 + 0.17 * Math.cos(3 * a) : 0.5 + 0.162 * Math.sin(6 * a)
    const root = i * 2.73
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k < sides; k++) {
        const f = (k * Math.PI * 2) / sides
        position.push(Math.cos(f), j / rows, Math.sin(f))
        wick.push(r * Math.sin(a), r * Math.cos(a), h, root)
        if (j === 0) continue
        const b = (i * (rows + 1) + j) * sides
        const x = b + k,
          y = b + ((k + 1) % sides)
        triangles.push(x - sides, x, y - sides, x, y, y - sides)
      }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('wick', new Float32BufferAttribute(wick, 4))
  geometry.setIndex(triangles)
  const time = { value: 0 }
  const material = new ShaderMaterial({
    uniforms: { clock: time },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      attribute vec4 wick;
      uniform float clock;
      varying float heat, edge, altitude;
      void main(){
        float t=position.y;
        float seed=wick.w;
        float wave=clock*(4.9+.73*sin(seed))+seed-8.*t;
        float size=.086+wick.z*.063;
        float w=size*(1.-pow(t,.89))*(1.+.21*sin(wave*1.33)+.12*cos(wave*2.3));
        w*=.56+.55*smoothstep(.0,.25,t);
        float h=wick.z*(.96+.10*sin(wave*.87)+.103*cos(clock*7.74+seed));
        vec2 bend=vec2(.11*sin(wave)+.07*cos(wave*.61),.111*cos(wave*.82+seed));
        vec2 centre=wick.xy*(1.-.42*t)+t*bend+t*t*vec2(.123,.026);
        vec3 pt=vec3(centre.x+w*position.x,t*h,centre.y+w*position.z);
        vec4 eye=modelViewMatrix*vec4(pt,1.);
        gl_Position=projectionMatrix*eye;
        vec3 n=normalize(normalMatrix*vec3(position.x,.35,position.z));
        edge=abs(dot(n,normalize(-eye.xyz)));
        heat=t+.053*sin(wave+position.z*2.+position.x)-.095*edge;
        altitude=pt.y;
      }`,
    fragmentShader: `
      varying float heat,edge,altitude;
      void main(){
        float u=smoothstep(.025,.64,heat);
        vec3 color=mix(vec3(1.,.85,.319),vec3(1.,.283,.022),u);
        color=mix(color,vec3(1.,.045,.003),smoothstep(.51,.94,heat));
        float alpha=smoothstep(.004,.119,altitude)*(.36+.64*smoothstep(.08,.75,edge))
                   *(1.-smoothstep(.38,1.02,heat));
        gl_FragColor=vec4(color,alpha);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(geometry, material)
  mesh.position.copy(fire).y -= 0.253
  mesh.name = 'campfire-flames'
  mesh.renderOrder = 1
  scene.add(mesh)
  const bed = new Model(true)
  for (let i = 0; i < 58; i++) {
    const a = i * 2.4,
      r = 0.057 + 0.445 * Math.sqrt(i / 58)
    bed.lump(
      [0xab240e, 0xec4d12, 0xff8725, 0x9d2009][i % 4],
      [r * Math.sin(a), 0.023 * Math.sin(5 * a), r * Math.cos(a)],
      [0.023 + 0.04 * (i % 3) * 0.5, 0.019, 0.029],
      [0.24, a, 0.12],
      1,
      0.06,
    )
  }
  const heat = new MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const coals = bed.build(scene, false, heat)
  coals.position.copy(fire).y -= 0.29
  coals.name = 'campfire-coals'
  return { mesh, time, coals, heat }
}

export function fireEffects(scene: Scene, fire: Vector3, bulbs: Model, lights: number[]) {
  const lampHalo = haloDots([-8.742, 12.826, -0.93], 1.45, 0xffa239)
  const bulbMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  const cableGlow = haloDots(lights, 1.07, 0xff9d39)
  const hearthLight = new PointLight(0xff913b, 3, 9)
  hearthLight.position.copy(fire).y += 0.353
  const hearthGlow = haloDots(fire.toArray(), 3.68, 0xff7120)
  bulbs.build(scene, false, bulbMaterial)
  scene.add(hearthLight, hearthGlow, lampHalo, cableGlow)

  const { mesh: flames, coals, heat, time: flameClock } = flameBed(scene, fire)
  const burn = firewood(scene)
  const sparks = haloDots(new Array(3 * 32).fill(0), 0.083, 0xffc76a)
  sparks.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float fade;\n' +
      shader.vertexShader.replace(
        '#include <logdepthbuf_vertex>',
        `
      fade=(1.-smoothstep(.4,1.9,position.y))*smoothstep(0.,.28,position.y);
      gl_PointSize*=.46+.68*fade;
      #include <logdepthbuf_vertex>`,
      )
    shader.fragmentShader =
      'varying float fade;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.a *= fade;',
      )
  }
  sparks.renderOrder = 2
  sparks.position.copy(fire)
  sparks.frustumCulled = false
  const particles = sparks.geometry.getAttribute('position')
  scene.add(sparks)

  return (time: number, night: number, lit: boolean) => {
    flames.visible = coals.visible = sparks.visible = hearthGlow.visible = cableGlow.visible = lit
    bulbMaterial.color.setScalar(lit ? 1 + night * 0.27 : 0.245 - 0.153 * night)
    lampHalo.material.opacity = 0.31 + night * 0.55
    if (!lit) {
      hearthLight.intensity = 0
      burn.value = 0
      return
    }
    const pulse = 1 + 0.11 * Math.sin(time * 11.53) + 0.076 * Math.sin(time * 17.18)
    cableGlow.material.opacity = 0.26 + night * 0.58
    hearthGlow.material.opacity = (0.37 + night * 0.47) * pulse
    hearthLight.intensity = (5.12 + 4.5 * night) * pulse
    flameClock.value = time
    heat.color.setScalar(0.84 + 0.18 * Math.sin(time * 4.87))
    burn.value = pulse * 0.975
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
