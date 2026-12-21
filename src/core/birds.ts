import * as T from 'three'
import { plumage, type Species } from './plumage'
import { random, smooth } from './shapes'

// Shared vertex motion keeps a flock in one draw. Fold the wrist on the
// recovery stroke. The tail steers, and the head stays level during banking.
function animatedBirds(scene: T.Scene, species: Species, count: number) {
  const geometry = plumage(species)
  const stroke = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(T.DynamicDrawUsage)
  const trim = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('stroke', stroke)
  geometry.setAttribute('trim', trim)
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
      attribute float joint;
      attribute vec2 stroke;
      attribute vec4 trim;
      attribute vec3 plumageUV;
      varying vec3 vStipple, vLocal;
      mat2 flex(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        vStipple=plumageUV;
        vLocal=position;
        vec3 bird = position;
        if (joint>.5 && joint<1.5) {
          float sideSign=sign(bird.x);
          float span=abs(bird.x);
          float root=smoothstep(.04,.175,span);
          float tip=smoothstep(.345,.67,span);
          vec2 wrist=vec2(.48 * sideSign,.09);
          vec2 shoulder=vec2(.078 * sideSign,.033);
          mat2 sweep=flex(-sideSign*max(0.,-stroke.y)*.39*tip);
          bird.xz=vec2(wrist.x,.06)+sweep*(bird.xz-vec2(wrist.x,.06));
          objectNormal.xz=sweep*objectNormal.xz;
          mat2 elbow=flex(sideSign*stroke.y*tip);
          mat2 hinge=flex(sideSign*stroke.x*root);
          bird.xy=wrist+elbow*(bird.xy-wrist);
          bird.xy=shoulder+hinge*(bird.xy-shoulder);
          objectNormal.xy=hinge*elbow*objectNormal.xy;
        }else if(joint>1.5 && joint<2.5){
          float f=smoothstep(.11,.4,-bird.z);
          bird.x*=1.+trim.x*f;
          mat2 rudder=flex(trim.y);
          bird.yz=vec2(0.,-.105)+rudder*(bird.yz-vec2(0.,-.105));
          objectNormal.yz=rudder*objectNormal.yz;
        }else if(joint>2.5){
          float f=smoothstep(.14,.25,bird.z);
          mat2 level=flex(trim.z*f);
          mat2 look=flex(trim.w*f);
          bird.xy=level*(bird.xy-vec2(0.,.042))+vec2(0.,.042);
          bird.xz=look*(bird.xz-vec2(0.,.219))+vec2(0.,.219);
          objectNormal.xy=level*objectNormal.xy;
          objectNormal.xz=look*objectNormal.xz;
        }
      `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=bird;')
    shader.fragmentShader =
      `
      varying vec3 vStipple, vLocal;
      // Use the resting surface for the pigment. Bars, quills and the bib
      // stay attached while the neck and feathers change shape.
      vec3 vane(vec3 tint) {
        float part=vStipple.x;
        if(part<.5)return tint;
        if(part<1.5){
          vec2 q=vStipple.yz;
          float shaft=abs(q.x-.5);
          float width=max(.019,fwidth(q.x));
          float line=1.-smoothstep(.005,width+.021,shaft);
          float ray=q.y*23.-shaft*5.;
          float light=sin(ray*6.2832)*(1.-smoothstep(.15,.57,fwidth(ray)));
          tint*=1.01+.061*light-.32*shaft*shaft;
          tint+=vec3(.039,.026,.013)*line*(1.-smoothstep(.04,.39,width));
          return tint;
        }
        vec3 p=vLocal;
        float angle=atan(p.x,-p.y+.041*smoothstep(.13,.29,p.z));
        float fluff=sin(angle*73.+p.z*48.)*.026+sin(p.z*81.-angle*48.)*.029;
        if(part<2.5)return tint*(1.+fluff*.25);
        if(part<3.5){
          float row=p.z*24.+.24*sin(6.*angle)+.34*abs(angle);
          float col=angle*3.26+.5*floor(row)+.12*sin(39.*p.z);
          vec2 uv=vec2(fract(col),fract(row))-.5;
          uv.x*=1.+.78*uv.y;
          float edge=length(uv*vec2(1.58,.987));
          float stripe=(1.-smoothstep(.19,.35,edge))*(1.-smoothstep(.16,.61,fwidth(row)));
          float bib=(1.-smoothstep(.123,.206,p.z))*smoothstep(-.236,-.146,p.z)*(1.-smoothstep(1.1,1.72,abs(angle)));
          tint=mix(tint,tint*vec3(.39,.28,.23),bib*stripe);
          tint*=1.+fluff;
        }
        return tint;
      }
    ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      diffuseColor.rgb=vane(diffuseColor.rgb);
    `,
      )
  }
  const mesh = new T.InstancedMesh(geometry, material, count)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  function upload() {
    stroke.needsUpdate = trim.needsUpdate = mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }
  return { mesh, stroke, trim, upload }
}

export function flights(scene: T.Scene, sea: boolean) {
  const count = sea ? 12 : 7
  const { mesh, stroke, trim, upload } = animatedBirds(scene, sea ? 'gull' : 'eagle', count)
  mesh.name = sea ? 'sea-gulls' : 'ridge-kites'
  const rnd = random(sea ? 155 : 388)
  const lead = new T.Vector3(),
    proxy = new T.Object3D()
  // Share a mean angular velocity within each thermal. A small, bounded
  // phase offset lets birds drift without overtaking and clipping a wing.
  const centers = sea
    ? [
        [-22, 29.4, -63],
        [-61, 22.75, 16],
        [-30, 27, 45],
      ]
    : [
        [-9, 38.15, -69],
        [45, 42, -86],
      ]
  const birds = Array.from({ length: count }, (_, i) => {
    const group = Math.floor(i / 4)
    const [x, y, z] = centers[group]
    const phase = [-0.84, 0.33, 2.15, 3.92][i % 4] + group * 0.94
    // Keep the other three in a separate altitude band so that they
    // don't repeatedly obscure the tracked bird as they circle.
    const layer = group === 0 ? (sea ? 6.65 : -5.65) : 0
    return {
      x,
      y: y + (i === 0 ? 0 : layer + (rnd() - 0.5) * 2.55),
      z,
      rx: i === 0 ? 13 : 12 + rnd() * 8,
      rz: i === 0 ? 9 : 8 + rnd() * 6,
      phase,
      speed: [0.205, 0.164, 0.182][group],
      drift: i === 0 ? 0 : 0.22 * rnd(),
      scale: (sea ? 0.81 : 1.13) * (i === 0 ? 1 : 0.74 + rnd() * 0.25),
    }
  })
  function update(t: number) {
    birds.forEach(({ x, y, z, rx, rz, phase, speed, drift, scale }, i) => {
      const a = t * speed + phase + drift * Math.sin(0.229 * t + phase * 2)
      const dx = rx * Math.cos(a),
        dz = -rz * Math.sin(a)
      const wave = 2 * a + phase
      const beat = t * ((sea ? 12.8 : 8.77) + 0.34 * Math.sin(phase * 5)) + phase * 4
      const interval = sea ? 1.07 : 0.648
      const power = smooth(sea ? -0.19 : 0.428, 0.859, Math.sin(interval * t + phase * 2 + 0.35 * Math.sin(wave)))
      const bank = -(sea ? 0.33 : 0.426) + 0.196 * Math.sin(wave + 0.61) + 0.05 * Math.cos(a * 3)
      proxy.position.set(
        x + rx * Math.sin(a),
        y + 1.16 * Math.sin(wave) - 0.021 * power * Math.sin(beat),
        z + rz * Math.cos(a),
      )
      proxy.rotation.set(-Math.atan2(2.32 * Math.cos(wave), Math.hypot(dx, dz)), Math.atan2(dx, dz), bank, 'YXZ')
      proxy.scale.setScalar(scale)
      proxy.updateMatrix()
      mesh.setMatrixAt(i, proxy.matrix)
      if (!i) lead.copy(proxy.position)
      const glide = 0.04 * Math.sin(wave) + 0.025 * Math.cos(t * 1.74 + phase)
      stroke.setXY(
        i,
        glide + power * (0.59 * Math.sin(beat) + 0.09),
        power * (0.48 * Math.sin(beat - 1.23) - 0.135) + 0.053 * Math.cos(2 * wave),
      )
      trim.setXYZW(
        i,
        0.135 * Math.cos(wave * 1.36) + power * 0.22,
        0.057 * Math.sin(wave) + power * 0.049 * Math.sin(beat - 1.7),
        -bank * 0.8,
        0.139 * Math.sin(1.69 * t + phase),
      )
    })
    upload()
  }
  update(0)
  return { lead, update }
}
