// Slopes, light and ripples are measured in metres on the surface of the pond.
export const pondFragment = `
varying vec3 worldRay;
varying vec2 vUv;
uniform sampler2D tex,depthField,reflectedGarden;
uniform mat4 mirrorMatrix;
uniform float mirrorStrength;
uniform vec3 sun, moon, horizon;
uniform float time, night, feedAge;
uniform vec2 feedCenter;
uniform vec4 koi[SHOAL_SIZE];

vec3 noiseAt(vec2 p){
  vec2 f=fract(p);
  return texture2D(tex,(floor(p)+f*f*(3.-2.*f)+.5)/256.).rgb-.5;
}
float ring(vec2 p,float age,float pixel){
  float d=length(p)-age*.69;
  float w=.019+.017*max(age,0.)+pixel*.48;
  float front=1.-smoothstep(.0,w,abs(d));
  float back=1.-smoothstep(.0,1.41*w,abs(d+.069));
  return (front-.66*back)*smoothstep(0.,.13,age)*(1.-smoothstep(.21,2.33,age));
}

void main(){
  vec2 p=worldRay.xz;
  vec3 ray=normalize(worldRay-cameraPosition);
  vec3 bed=texture2D(depthField,vUv).rgb;
  float depth=bed.r*1.594;
  float pixel=max(length(dFdx(p)),length(dFdy(p)));
  float near=1.-smoothstep(.018,.105,pixel);
  float shallow=1.-smoothstep(.09,.91,depth);

  // Crossing ripples carried by a slow eddy. Fade the capillary waves
  // as their footprints shrink to prevent sparkle at the opposite bank.
  vec3 wind=noiseAt(p*.76+vec2(.113,-.09)*time);
  vec2 local=mat2(.82,-.572,.572,.82)*p;
  vec3 drift=noiseAt(local*2.43+vec2(-.28,.34)*time+wind.rg*.66);
  vec3 fine=noiseAt(p*7.4+vec2(.43,.67)*time+1.07*drift.gb);
  vec2 tilt=.039*wind.rg+.072*drift.gb+.062*near*fine.rb;
  tilt+=.013*vec2(cos(dot(p,vec2(8.,4.1))+time*2.+wind.g*4.),
                  sin(dot(p,vec2(-3.3,12.5))-time*2.35+wind.r*5.));
  float rings=0.;
  if(feedAge<9.){
    vec2 v=p-feedCenter+.022*drift.gb;
    rings=ring(v,feedAge-.83,pixel)+.53*ring(v,feedAge-1.16,pixel);
    rings+=.74*ring(v-vec2(-.36,.15),feedAge-.95,pixel);
    rings+=.61*ring(v-vec2(.32,-.23),feedAge-1.21,pixel);
    rings+=.45*ring(v-vec2(.08,.17),feedAge-4.26,pixel);
    rings+=.37*ring(v-vec2(.26,-.19),feedAge-6.53,pixel);
    tilt+=rings*v/max(.08,length(v))*.16;
  }
  float fishShadow=0.;
  for(int i=0;i<SHOAL_SIZE;i++){
    vec2 v=p-koi[i].xy;
    if(dot(v,v)>.98) continue;
    vec2 axis=koi[i].zw;
    float x=dot(v,vec2(axis.y,-axis.x));
    float z=dot(v,axis);
    float wake=(1.-smoothstep(.03,.156,abs(abs(x)+z*.33-.08)))*smoothstep(-.89,-.25,z)*(1.-smoothstep(-.2,.15,z));
    tilt+=wake*.032*axis*sin(21.*z-time*5.4+drift.b);
    // The apparent shadow is offset by refraction through the water.
    vec2 shadow=v+ray.xz*depth*.38+sun.xz*depth*.31;
    fishShadow=max(fishShadow,1.-smoothstep(.1,.46,length(vec2(dot(shadow,axis)*.72,dot(shadow,vec2(axis.y,-axis.x))*1.7))));
  }

  vec3 N=normalize(vec3(tilt.x,1.,tilt.y));
  vec3 reflected=reflect(ray,N);
  float facing=clamp(dot(-ray,N),0.,1.);
  float grazing=pow(1.-facing,2.8);
  float sunlight=smoothstep(-.04,.12,sun.y);
  float moonlight=smoothstep(.04,.27,moon.y)*smoothstep(.47,.89,night);
  float deck=(1.-smoothstep(1.55,2.1,abs(p.x)))*(1.-smoothstep(5.8,6.24,abs(p.y+1.35)));
  float contact=max(bed.g,bed.b);
  float light=(1.-.84*deck)*(1.-.78*contact);
  vec3 jade=mix(vec3(.078,.36,.357),vec3(.041,.116,.174),night);
  vec3 sand=mix(vec3(.53,.603,.372),vec3(.13,.218,.25),night);
  vec3 water=mix(jade,sand,shallow*.86);
  water*=.82+.21*light+.15*wind.r+.09*drift.b;
  // Dappled light through the canopy and small moving caustics on the bed.
  vec2 bottom=p+ray.xz*depth*.51+tilt*(.23+.75*depth);
  vec3 stone=noiseAt(bottom*4.9);
  vec3 caustic=noiseAt(bottom*2.8+.78*drift.rg+vec2(.19,-.12)*time);
  float lace=1.-smoothstep(.0,.089,abs(caustic.r-caustic.b));
  float canopy=smoothstep(-.23,.28,wind.g+stone.g*.15);
  water+=vec3(.109,.137,.082)*sunlight*near*light*facing*canopy*(.7+.67*shallow)*(lace+.25+stone.r*.41);
  water*=1.-.34*fishShadow-.21*contact;

  vec4 mirror=mirrorMatrix*vec4(worldRay,1.);
  vec2 coord=mirror.xy/max(.0001,mirror.w)*.5+.5;
  // Disturb only the reflected light. The stones, pads and pier footprints
  // remain fixed as the wind or a feeding ripple passes over them.
  vec2 warp=tilt*(.2+.137*facing)+.0041*near*fine.rg;
  vec2 uv=coord+warp*(.21+.79*smoothstep(.0,.32,depth))*(1.-contact*.67);
  vec2 extent=abs(uv-.5);
  float blend=mirrorStrength*(1.-smoothstep(.44,.5,max(extent.x,extent.y)));
  vec3 garden=texture2D(reflectedGarden,clamp(uv,vec2(.001),vec2(.999)),.7).rgb;
  vec3 reflection=mix(horizon*.74,sRGBTransferOETF(vec4(garden,1.)).rgb,blend);
  float amount=clamp(.14+.55*grazing+.2*(1.-facing),.1,.9)*(1.-contact*.6);
  water=mix(water,reflection,amount);
  float sunSpark=pow(max(0.,dot(reflected,sun)),920.)*sunlight;
  float moonSpark=pow(max(0.,dot(reflected,moon)),560.)*moonlight;
  water+=light*(vec3(1.,.86,.57)*sunSpark+.54*vec3(.63,.77,.97)*moonSpark);
  float edge=(1.-smoothstep(.003,.04,depth))*.14;
  edge+=.18*smoothstep(.6,.83,contact)*(1.-smoothstep(.82,1.,contact))*(.52+.72*wind.b);
  float glimmer=smoothstep(.045,.076,tilt.x+.74*tilt.y)*smoothstep(.02,.41,wind.g);
  water+=mix(vec3(.95,.953,.761),vec3(.39,.54,.73),night)*
    (edge*(.53+.91*drift.r)+.32*rings+.4*glimmer*near*light);
  float opacity=.39+.34*grazing+.12*shallow+.085*contact+.077*fishShadow;
  gl_FragColor=sRGBTransferEOTF(vec4(max(vec3(0.),water),min(.97,opacity)));
  #include <colorspace_fragment>
}`
