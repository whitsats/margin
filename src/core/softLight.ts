import { atmosphere } from './atmosphere'
import { windField } from './skyShader'
import * as T from 'three'
import { buildInSlices } from './scene'

// Use the depth from the scene pass. The second pass is a single triangle at
// half resolution, independent of how many leaves or props are on screen.
const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = position.xy * .5 + .5;
  gl_Position = vec4(position.xy, 0., 1.);
}`

const indirect = `
varying vec2 vUv;
uniform sampler2D imageTex, depthTex;
uniform vec2 pixel, screen, planes;

vec3 viewPoint(vec2 uv) {
  // Reconstruct in metres so a cup casts a much smaller shadow than a wall.
  float d = texture2D(depthTex,uv).r;
  float z = planes.x * planes.y / (planes.y - d * (planes.y-planes.x));
  return vec3((uv*2.-1.)*screen*z, -z);
}
vec3 toward(vec3 P, vec2 centre, vec2 offset) {
  vec3 a = viewPoint(centre+offset)-P;
  vec3 b = P-viewPoint(centre-offset);
  return abs(a.z)<abs(b.z) ? a : b;
}
void main() {
  // Depth has nearest filtering. Sampling on the border of two texels gives
  // inconsistent normals even on a perfectly flat desk.
  vec2 centre = (floor(vUv/pixel+.001)+.5)*pixel;
  vec3 P = viewPoint(centre);
  vec4 surface = texture2D(imageTex,vUv);
  vec3 col = surface.rgb;
  float occ = 0.;
  if (-P.z < 42.) {
    vec3 dx = toward(P,centre,vec2(pixel.x,0.));
    vec3 dy = toward(P,centre,vec2(0.,pixel.y));
    vec3 N = normalize(cross(dx,dy) + vec3(0.,0.,1.e-12));
    float range = clamp(.079 - P.z*.052,.09,1.24);
    vec2 footprint = min(screen.yy / screen * .085, .48*range / (-P.z*screen));
    float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
    float a = 6.28318 * noise;
    vec2 dir = vec2(cos(a),sin(a));
    for(int i=0;i<12;i++) {
      float t = (float(i)+.65)/12.;
      vec2 uv = centre + dir*footprint*(.048+.95*t*t);
      // Evaluate at actual pixel centres, avoiding false relief on flat surfaces.
      uv = (floor(uv / pixel)+.5)*pixel;
      vec3 v = viewPoint(uv)-P;
      float rr = dot(v,v) + 1e-7;
      float facing = max(0., dot(N,v)*inversesqrt(rr)-.075);
      // Neighbouring faces of a continuous hillside aren't two objects
      // touching. Keep the contact from stones, grass and posts on the hill.
      if (surface.a < .95 && facing > 0.)
        facing *= smoothstep(.22,.86,texture2D(imageTex,uv).a);
      occ += facing * max(0.,1.-rr/(range*range));
      dir = mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    occ = min(.86,occ*.31)*(1.-smoothstep(15.,42.,-P.z));
  }
  // Retain only light sources and strong sunlit highlights for a soft shoulder.
  float luma = dot(col,vec3(.26,.62,.12));
  gl_FragColor = vec4(col*smoothstep(.47,.93,luma),occ);
}`
const finish = `
varying vec2 vUv;
uniform sampler2D imageTex, shadeTex, depthTex, airMap;
uniform vec2 pixel, planes, screen;
uniform vec3 keyRay, airTint, veil;
uniform vec2 conditions;
uniform vec4 tunnel;
uniform mat4 eyeToWorld;
${windField}
// The depth texture is already available for the contact pass. Use it
// to position a moving patch of shade in metres across all materials.
vec3 airLight(vec3 col) {
  float depth=texture2D(depthTex,vUv).r;
  if(depth>=.999999 || conditions.y<0.) return col;
  float z=planes.x*planes.y/(planes.y-depth*(planes.y-planes.x));
  vec3 delta=mat3(eyeToWorld)*vec3((vUv*2.-1.)*screen*z,-z);
  float dist=length(delta);
  if(dist>165.) return col;
  vec3 p=eyeToWorld[3].xyz+delta;
  vec3 ray=delta/dist;
  // Mountain haze stops at the mouth. Otherwise the receding train leaves
  // a dark silhouette on a brighter patch of fog deep inside the bore.
  if(tunnel.z>0. && abs(p.x-tunnel.x)<tunnel.z && p.y<tunnel.w && abs(p.z)>tunnel.y) {
    dist=max(0.,dist-(abs(p.z)-tunnel.y)/max(.01,abs(ray.z)));
    p=eyeToWorld[3].xyz+ray*dist;
  }
  float day=1.-smoothstep(.25,.89,conditions.y);
  float front=max(0.,dot(keyRay,ray));
  float lum=dot(col,vec3(.23,.68,.09));
  float t=conditions.x;
  float exposed=smoothstep(.04,.25,lum)*(1.-smoothstep(44.,115.,dist));
  if(day>.002 && exposed>.002){
    vec2 q=cloudPoint(p,keyRay,t);
    float cover=mass(q,t)+veil.x-.14*keyRay.y;
    cover-=veil.y*.58*(1.-smoothstep(.08,.56,abs(keyRay.x-.09)))*smoothstep(.022,.105,keyRay.y);
    float penumbra=smoothstep(.323,.645,cover);
    // Gentle warm islands of light between the cooler cloud shadows.
    col*=1.+day*exposed*mix(vec3(.068,.047,.016),vec3(-.245,-.203,-.132),penumbra);
  }

  float haze=smoothstep(5.,84.,dist)*(1.-smoothstep(105.,165.,dist));
  vec3 scatter=airTint*mix(vec3(.84,.952,1.04),vec3(1.28,1.11,.96),pow(front,6.)*day);
  if(haze>.001){
    float strata=airNoise(vec2(p.x*.036+p.z*.018+t*.012,p.y*.17-.004*t));
    float wisp=(.54+strata*.65)*(1.-smoothstep(.04,.43,abs(ray.y)));
    col=mix(col,scatter,haze*wisp*(.137+.094*veil.z));
  }
  float halo=pow(front,14.)*smoothstep(1.8,45.,dist)*(1.-smoothstep(90.,164.,dist));
  return col+scatter*halo*(.057+.113*day*veil.z);
}
void main() {
  vec3 col = texture2D(imageTex,vUv).rgb;
  vec4 centre = texture2D(shadeTex,vUv);
  float occ = centre.a*3.;
  vec3 light = centre.rgb;
  vec2 dir = vec2(1., 0.);
  for(int i=0;i<6;i++) {
    vec2 d = dir*pixel;
    vec4 t = texture2D(shadeTex,vUv+2.65*d);
    occ += t.a;
    light += t.rgb + texture2D(shadeTex,vUv+8.*d).rgb;
    dir = mat2(.5,-.8660254,.8660254,.5)*dir;
  }
  float shade = clamp(occ/9.,0.,.69);
  // Preserve lit paper, flames and emissive windows. Faint cool bounce in shade.
  float lum = dot(col,vec3(.26,.62,.12));
  col *= 1.-vec3(1.04,1.,.91)*shade*(1.-.8*smoothstep(.43,.94,lum));
  col += .112*light/13.;
  col = airLight(col);
  col *= vec3(1.012,1.,.982);
  col += vec3(.002,.0026,.004)*(1.-lum);
  gl_FragColor = vec4(col,1.);
  #include <colorspace_fragment>
}`

export function softLight(renderer: T.WebGLRenderer) {
  const size = new T.Vector2()
  const pixel = new T.Vector2(),
    screen = new T.Vector2(),
    planes = new T.Vector2()
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType)
  // Only the scene needs MSAA. Both fullscreen passes are depth-free.
  const target = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    depthTexture: depth,
    samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  const shade = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const triangle = new T.BufferGeometry()
  triangle.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const screenCamera = new T.Camera()
  const uniforms = {
    imageTex: { value: target.texture },
    depthTex: { value: depth },
    shadeTex: { value: shade.texture },
    airMap: { value: null as T.Texture | null },
    eyeToWorld: { value: new T.Matrix4() },
    keyRay: { value: new T.Vector3() },
    conditions: { value: new T.Vector2(0, -1) },
    tunnel: { value: new T.Vector4() },
    airTint: { value: new T.Color() },
    veil: { value: new T.Vector3() },
    pixel: { value: pixel },
    screen: { value: screen },
    planes: { value: planes },
  }
  function pass(fragmentShader: string) {
    const mesh = new T.Mesh(
      triangle,
      new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthWrite: false, depthTest: false }),
    )
    mesh.frustumCulled = false
    return mesh
  }
  const lighting = pass(indirect),
    composite = pass(finish)
  function draw(scene: T.Scene, camera: T.PerspectiveCamera) {
    renderer.getDrawingBufferSize(size)
    if (size.x < 2 || size.y < 2 || renderer.capabilities.maxSamples < 2) {
      renderer.render(scene, camera)
      return
    }
    if (size.x !== target.width || size.y !== target.height) {
      target.setSize(size.x, size.y)
      shade.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2))
      pixel.set(1 / size.x, 1 / size.y)
    }
    planes.set(camera.near, camera.far)
    screen.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5])
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    const sky = atmosphere.get(scene)
    if (sky) {
      uniforms.airMap.value = sky.tex
      if (scene.userData.tunnel) uniforms.tunnel.value.copy(scene.userData.tunnel)
      else uniforms.tunnel.value.set(0, 0, 0, 0)
      uniforms.eyeToWorld.value.copy(camera.matrixWorld)
      uniforms.keyRay.value.copy(sky.key)
      uniforms.conditions.value.set(sky.clock.value, sky.night.value)
      uniforms.airTint.value.copy(sky.haze)
      uniforms.veil.value.copy(sky.veil)
    } else uniforms.conditions.value.y = -1
    renderer.setRenderTarget(shade)
    renderer.render(lighting, screenCamera)
    renderer.setRenderTarget(null)
    renderer.render(composite, screenCamera)
    return target
  }

  async function prepare(scene: T.Scene, camera: T.PerspectiveCamera, signal: AbortSignal) {
    // Compile for the same output colour space and tone mapping as the scene pass.
    const previous = renderer.getRenderTarget()
    const first = renderer.info.programs?.length ?? 0
    let compiled
    try {
      if (renderer.capabilities.maxSamples >= 2) renderer.setRenderTarget(target)
      compiled = renderer.compileAsync(scene, camera)
    } finally {
      renderer.setRenderTarget(previous)
    }
    const added = renderer.info.programs?.slice(first) ?? []
    await compiled
    signal.throwIfAborted()
    // Three defers the uniform and attribute lookups to first use. Doing those
    // queries between draws forces the GPU to finish each preceding batch.
    function* warmPrograms() {
      for (const program of added) {
        program.getUniforms()
        yield
      }
    }
    if (added.length) await buildInSlices(warmPrograms(), signal)
  }
  return Object.assign(draw, { prepare })
}
