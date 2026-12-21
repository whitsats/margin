import * as T from 'three'

// Build the distance field once, in metres. Use the cut through the meshes
// at sea level so both feet of the arch, the outlying rocks and the actual
// beach get their own lines of surf, even around an overhang.
const span = 384
const grid = 1536
const step = grid / span
const scale = 3 * step
export function shoreline(scene: T.Scene, stone: T.Material) {
  const data = new Uint8Array(grid * grid).fill(255)
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3()
  const from = new T.Vector3(),
    to = new T.Vector3()
  function mark(top: T.Vector3, l: T.Vector3, r: T.Vector3) {
    from.lerpVectors(top, l, top.y / (top.y - l.y))
    to.lerpVectors(top, r, top.y / (top.y - r.y))
    const samples = Math.max(1, Math.ceil(from.distanceTo(to) * step))
    for (let k = 0; k <= samples; k++) {
      const f = k / samples
      const x = Math.floor(grid / 2 + step * (from.x + f * (to.x - from.x)))
      const z = Math.floor(grid / 2 + step * (from.z + f * (to.z - from.z)))
      if (x >= 0 && x < grid && z >= 0 && z < grid) data[x + z * grid] = 0
    }
  }
  // Terrain, cliff and rock batches all use world-space vertices.
  for (const obj of scene.children) {
    if (
      !(obj instanceof T.Mesh) ||
      !(obj.material === stone || obj.name === 'island-terrain' || obj.name === 'offshore-cliffs')
    )
      continue
    const { attributes, index } = obj.geometry as T.BufferGeometry
    const p = attributes.position
    const ids = index?.array
    for (let i = 0; i < (ids?.length ?? p.count); i += 3) {
      const ia = ids?.[i] ?? i,
        ib = ids?.[i + 1] ?? i + 1,
        ic = ids?.[i + 2] ?? i + 2
      const above = p.getY(ia) > 0,
        left = p.getY(ib) > 0,
        right = p.getY(ic) > 0
      if (above === left && above === right) continue
      a.fromBufferAttribute(p, ia)
      b.fromBufferAttribute(p, ib)
      c.fromBufferAttribute(p, ic)
      if (left === right) mark(a, b, c)
      else if (above === left) mark(c, a, b)
      else mark(b, a, c)
    }
  }
  // Two-pass chamfer distance. Axial steps cost 3, diagonals cost 4.
  for (let z = 1; z < grid - 1; z++) {
    for (let i = z * grid + 1; i < (z + 1) * grid - 1; i++) {
      data[i] = Math.min(
        data[i],
        data[i - 1] + 3,
        data[i - grid] + 3,
        data[i - grid - 1] + 4,
        data[i - grid + 1] + 4,
      )
    }
  }
  for (let z = grid - 2; z > 0; z--) {
    for (let i = (z + 1) * grid - 2; i > z * grid; i--) {
      data[i] = Math.min(
        data[i],
        data[i + 1] + 3,
        data[i + grid] + 3,
        data[i + grid - 1] + 4,
        data[i + grid + 1] + 4,
      )
    }
  }
  const tex = new T.DataTexture(data, grid, grid, T.RedFormat)
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

// One-metre spacing along the boat route, coarser beyond the islands.
export function waveGrid() {
  const n = 264
  const plane = new T.PlaneGeometry(n, n, n, n).rotateX(-Math.PI / 2)
  const p = plane.attributes.position
  function expand(x: number) {
    const edge = Math.max(0, Math.abs(x) - 104) / 28
    return x + Math.sign(x) * 338 * edge ** 3
  }
  for (let i = 0; i < p.count; i++) p.setXYZ(i, expand(p.getX(i)), 0, expand(p.getZ(i)))
  return plane
}

// Wave number in rad/m, amplitude in m. The hulls sample the same swell
// as the vertex shader. Short ripples affect light, not the passengers.
const swell = [
  [0.51, 0.146, 0.067],
  [0.39, -0.55, 0.034],
  [0.92, 0.063, 0.022],
  [0.81, 0.72, 0.013],
].map(([x, z, a]) => ({ x, z, a, speed: 0.82 * Math.sqrt(9.81 * Math.hypot(x, z)) }))

export function seaLevel(x: number, z: number, t: number) {
  let y = 0
  for (const w of swell) y += w.a * Math.sin(w.x * x + w.z * z - w.speed * t)
  return y * (1 - T.MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z)), 91, 136))
}

const values = (key: keyof (typeof swell)[number]) => 'vec4(' + swell.map((w) => w[key].toFixed(7)).join(',') + ')'

export const swellVertex = `
uniform float time;
varying vec3 seaPoint;
varying vec2 slope;
void main(){
  vec2 p=position.xz;
  vec4 kx=${values('x')}, kz=${values('z')};
  vec4 w=kx*p.x+kz*p.y-time*${values('speed')};
  float fade=1.-smoothstep(91.,136.,max(abs(p.x),abs(p.y)));
  vec4 size=${values('a')}*fade;
  vec4 tilt=cos(w)*size;
  slope=vec2(dot(tilt,kx),dot(tilt,kz));
  seaPoint=vec3(p.x,dot(size,sin(w)),p.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(seaPoint,1.);
}`

export const waterFragment = `
varying vec3 seaPoint;
varying vec2 slope;
uniform sampler2D tex, waves;
uniform vec3 sun,moon,horizon,offshore,lagoon;
uniform float time,night;
uniform vec4 wake;
float noiseAt(vec2 p){
  vec2 f=fract(p);
  return texture2D(tex,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}

// Slopes from four crossing wave trains per band. Fade subpixel frequencies
// independently to keep a distant surface steady when turning or zooming.
vec3 ripples(vec2 p, vec4 kx, vec4 kz, vec4 omega, vec4 amp, float footprint){
  vec4 phase=p.x*kx+p.y*kz-time*omega;
  vec4 energy=amp*(1.-smoothstep(vec4(.6),vec4(3.2),footprint*sqrt(kx*kx+kz*kz)));
  vec4 st=cos(phase)*energy;
  return vec3(dot(st,kx),dot(st,kz),dot(energy,sin(phase)));
}
float shoreDistance(vec2 p){
  float shore=texture2D(waves,p/${span.toFixed(1)}+.5).r*${(255 / scale).toFixed(2)};
  return mix(shore,22.,smoothstep(180.,191.,max(abs(p.x),abs(p.y))));
}
void main(){
  vec2 p=seaPoint.xz;
  vec3 view=seaPoint-cameraPosition;
  float dist=length(view);
  vec3 ray=view/dist;
  float coast=shoreDistance(p);
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  float detail=1.-smoothstep(.052,.23,footprint);
  float spanPixel=min(footprint,.39*footprint+1.5*dist/1000.);
  float day=1.-night;

  // Wave fronts bend and split on the backs of the larger swells.
  vec2 q=p+slope*2.3+vec2(.36,-.23)*sin(dot(p,vec2(.41,-.65))-time*.83);
  vec3 mids=ripples(q,vec4(2.86,3.9,5.02,-2.94),vec4(.81,-2.55,-.46,5.95),
    vec4(4.52,5.67,5.92,6.95),vec4(.015,.0082,.007,.0054),spanPixel);
  vec2 bend=.082*vec2(sin(3.59*p.y+2.4*p.x-4.2*time),sin(2.52*p.y-3.03*p.x-3.7*time));
  vec3 small=ripples(q+bend+.34*mids.xy,vec4(9.5,12.5,5.98,18.1),vec4(2.96,-5.76,15.74,-2.13),
    vec4(8.37,9.61,10.54,11.86),vec4(.0047,.0032,.00222,.00154),spanPixel);
  vec3 fine=ripples(q+.45*bend+.19*mids.xy+.064*small.xy,vec4(24.4,28.6,-18.24,54.3),vec4(5.1,-17.8,37.1,-9.2),
    vec4(12.73,15.13,16.6,19.55),vec4(.00127,.00089,.00057,.00042),spanPixel);
  vec2 tilt=slope+mids.xy+small.xy+fine.xy;
  vec3 n=normalize(vec3(-tilt.x,1.,-tilt.y));
  float y=seaPoint.y+mids.z+small.z;
  float facing=clamp(dot(n,-ray),0.,1.);
  float fresnel=pow(1.-facing,4.);
  vec3 key=mix(sun,moon,smoothstep(.5,.91,night));
  float front=dot(-tilt,key.xz);

  // Stable underwater colour. Only the apparent position of the seabed
  // changes through the ripples; open water gets its motion from light.
  vec2 bottom=p+tilt*(.9+.8*facing);
  float sand=noiseAt(bottom*.28)-.5;
  float shoal=1.-smoothstep(.2,18.,coast+2.65*sand);
  float shallow=1.-smoothstep(.2,7.5,coast);
  vec3 water=mix(offshore,lagoon,clamp(shoal*.84+.08+.095*sand,0.,1.));
  water+=day*vec3(.13,.089,.033)*shallow*facing*(.71+.66*sand);
  water*=1.+.61*front+.29*y;
  vec3 reflected=reflect(ray,n);
  vec3 sky=mix(horizon,vec3(.35,.66,.84),day*smoothstep(.0,.76,reflected.y));
  // The dark line at a cliff breaks up across the wave facets. Project
  // the shore mask in the reflection direction instead of tinting the
  // exposed and sheltered sides of the island the same colour.
  vec2 reach=reflected.xz*(1.-smoothstep(.08,.88,reflected.y));
  vec2 at=p+tilt*1.62;
  float rock=1.-smoothstep(.1,2.6,shoreDistance(at+reach*1.6));
  rock=max(rock,.86*(1.-smoothstep(.36,3.72,shoreDistance(at+reach*4.47))));
  rock=max(rock,.58*(1.-smoothstep(.71,5.,shoreDistance(at+reach*8.95))));
  rock*=1.-smoothstep(.14,.7,reflected.y);
  float rim=.043+fresnel*.33;
  water*=1.-rock*.24;
  sky=mix(sky,vec3(.12,.237,.28),rock*.86);
  water=mix(water,sky,rim);
  water+=vec3(.107,.174,.212)*(.36+.64*day)*(front+.65*y);
  // Diffuse skylight catches short faces at a grazing angle. Use the
  // local tangent so the same crest changes brightness along its length.
  float glancing=dot(tilt,ray.xz);
  float lines=smoothstep(.079,.166,glancing+.52*mids.z+.23*front);
  float spark=smoothstep(.146,.218,glancing+.36*front);
  water+=mix(vec3(.074,.123,.124),vec3(.026,.055,.086),night)*(lines+spark*.98)*(1.-.63*rock);
  water*=1.-.075*smoothstep(.034,.142,-glancing);

  // Short, directional sun and moon glints. No white pigment drifting
  // across open water. Keep a broken band of light below a low sun.
  float solar=smoothstep(-.04,.082,sun.y);
  float lunar=smoothstep(-.01,.2,moon.y)*smoothstep(.52,.94,night);
  float sunRay=max(0.,dot(reflected,sun));
  float moonRay=max(0.,dot(reflected,moon));
  float crisp=1.-smoothstep(.12,.67,footprint);
  float glint=pow(sunRay,80.+640.*crisp);
  float shade=pow(sunRay,21.);
  float shine=pow(moonRay,84.+520.*crisp);
  water+=solar*vec3(1.,.857,.624)*(.87*glint+.073*shade)*(1.-.96*rock);
  water+=lunar*vec3(.65,.84,1.)*(.54*shine+.055*pow(moonRay,20.))*(1.-.96*rock);
  // Occasional narrow wind streaks on the steepest wavelets.
  vec3 white=mix(vec3(.937,.991,.975),vec3(.34,.52,.65),night);
  float crest=mids.z+small.z+.055*y;
  float edge=smoothstep(.020,.026,crest)*smoothstep(.032,.124,-tilt.x);
  water=mix(water,white,edge*(.14+.26*day));

  // Shore waves run up, split into thin threads and recede. Sample
  // texture noise only here, where turbulence carries bubbles.
  float t=time;
  float grain=noiseAt(2.5*p-vec2(.34,.15)*t+1.56*tilt);
  float foamNoise=mix(.5,noiseAt(12.3*p+.77*t+tilt),detail);
  float froth=.57*grain+.43*foamNoise;
  float swash=coast+.23*(grain-.5)+.88*y+.14*sin(1.65*t+.46*p.y+.27*p.x);
  float lip=1.-smoothstep(.025,.31,swash+.22*(.5-foamNoise));
  float ring=abs(fract(.72*swash+.41*t+.17*grain)-.5);
  float lace=(1.-smoothstep(.008,.097,ring))*smoothstep(.28,.71,froth);
  float fringe=lip*(.36+.61*froth)+lace*(1.-smoothstep(.22,1.94,coast))*.81;
  water*=.69+.31*smoothstep(.0,1.5,coast);
  water=mix(water,white,min(fringe,.91));

  vec2 bow=vec2(sin(wake.z),cos(wake.z));
  vec2 relative=p-wake.xy;
  float along=dot(relative,bow);
  float across=abs(dot(relative,vec2(bow.y,-bow.x)));
  float hull=length(vec2(across,along*.32));
  water*=.73+.27*smoothstep(.71,1.87,hull+.055*grain);
  float swell=abs(across-.89-.22*along+.19*(grain-.5)+.5*y);
  float trail=(1.-smoothstep(.012,.29,swell))*smoothstep(-2.6,0.,along)
              *(1.-smoothstep(1.,8.,along))*wake.w;
  water=mix(water,white,trail*(.13+.82*froth));
  water=mix(water,horizon,smoothstep(65.,275.,dist)*.65);
  water=mix(water,horizon,night*night*smoothstep(31.,149.,dist)*.8);
  gl_FragColor=sRGBTransferEOTF(vec4(max(water,vec3(.0)),1.-smoothstep(150.,345.,dist)));
  #include <colorspace_fragment>
}`
