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
  [0.42, 0.24, 0.048],
  [-0.26, 0.52, 0.036],
  [0.62, -0.48, 0.025],
  [-0.56, -0.66, 0.017],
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

// Smooth quintic 2D value noise with analytical gradient so specular facets
// stay free of lattice seams and long directional striping.
vec3 noiseGrad(vec2 p){
  vec2 i=floor(p);
  vec2 f=fract(p);
  vec2 u=f*f*f*(f*(f*6.-15.)+10.);
  vec2 du=30.*f*f*(f*(f-2.)+1.);
  float a=texture2D(tex,(i+vec2(.5,.5))/256.).r;
  float b=texture2D(tex,(i+vec2(1.5,.5))/256.).r;
  float c=texture2D(tex,(i+vec2(.5,1.5))/256.).r;
  float d=texture2D(tex,(i+vec2(1.5,1.5))/256.).r;
  float k1=b-a,k2=c-a,k3=a-b-c+d;
  return vec3(du.x*(k1+k3*u.y),du.y*(k2+k3*u.x),a+k1*u.x+k2*u.y+k3*u.x*u.y-.5);
}

// Rotated, counter-drifting 2D wave-chop octave with footprint anti-aliasing.
vec3 chopBand(vec2 p,vec2 dir,float scale,float speed,float slopeAmp,float span){
  float energy=1.-smoothstep(.55,2.85,span*scale*2.2);
  if(energy<=.001) return vec3(0.);
  vec2 q=vec2(dir.x*p.x+dir.y*p.y,-dir.y*p.x+dir.x*p.y)*scale-vec2(time*speed,0.);
  vec3 g=noiseGrad(q);
  vec2 grad=vec2(dir.x*g.x-dir.y*g.y,dir.y*g.x+dir.x*g.y);
  float amp=slopeAmp*energy;
  return vec3(grad*amp,g.z*(amp/scale));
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

  // Multi-directional 2D wave chop domain-warped across five scales plus two
  // evenly spread, noise-warped crossing bands keeps ripples crisp and
  // cellular without forming parallel stripes at grazing angles.
  vec2 q=p+slope*1.6;
  vec3 c0=chopBand(q,vec2(.9205,.3907),.42,.48,.088,spanPixel);
  vec3 c1=chopBand(q+c0.xy*.85+vec2(37.2,19.4),vec2(.6018,-.7986),.88,.72,.095,spanPixel);
  vec3 c2=chopBand(q+(c0.xy+c1.xy)*.52+vec2(-23.7,51.8),vec2(-.2924,.9563),1.85,1.05,.092,spanPixel);
  vec3 c3=chopBand(q+(c1.xy+c2.xy)*.28+vec2(71.5,-43.2),vec2(-.7771,-.6293),3.85,1.45,.082,spanPixel);
  vec3 c4=chopBand(q+c3.xy*.16+vec2(-58.1,-67.3),vec2(.5150,.8572),7.90,1.95,.064,spanPixel);
  vec2 warp=c0.xy*1.65+vec2(c0.z,c1.z)*2.4;
  vec3 mids=ripples(q+warp,
    vec4(2.56,2.15,-1.24,-2.14),vec4(1.36,-2.31,3.07,-2.65),
    vec4(4.80,5.01,5.13,5.21),vec4(.0068,.0062,.0058,.0054),spanPixel);
  vec3 small=ripples(q+warp*.48+c1.xy*.55+mids.xy*.42,
    vec4(3.95,9.35,-8.38,-1.35),vec4(8.10,-3.04,6.31,-11.02),
    vec4(8.46,8.84,9.13,9.39),vec4(.0021,.0019,.0018,.0016),spanPixel);
  vec2 tilt=slope+c0.xy+c1.xy+c2.xy+c3.xy+c4.xy+mids.xy+small.xy;
  vec3 n=normalize(vec3(-tilt.x,1.,-tilt.y));
  float chopH=.32*c0.z+.55*c1.z+.85*c2.z+c3.z+mids.z+small.z;
  float y=seaPoint.y+chopH;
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
  // Diffuse skylight catches short 2D facets facing the viewer.
  float glancing=dot(tilt,ray.xz);
  float lines=smoothstep(.075,.205,glancing+.36*chopH+.22*front);
  float spark=smoothstep(.145,.255,glancing+.34*front);
  water+=mix(vec3(.074,.123,.124),vec3(.026,.055,.086),night)*(lines*.88+spark*1.05)*(1.-.63*rock);
  water*=1.-.075*smoothstep(.038,.152,-glancing);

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
  // Occasional small wind flecks on the steepest short wavelet crests.
  vec3 white=mix(vec3(.937,.991,.975),vec3(.34,.52,.65),night);
  float crest=c1.z+c2.z+mids.z+small.z+.05*y;
  float edge=smoothstep(.044,.076,crest)*smoothstep(.13,.24,length(tilt));
  water=mix(water,white,edge*(.13+.24*day));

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
