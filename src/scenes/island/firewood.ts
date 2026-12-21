import * as T from 'three'
import { fireBase } from './outdoors'

// A single draw for four logs. The end grain and bark use the original
// cylinder coordinates so their texture follows the taper and bends.
export function firewood(scene: T.Scene) {
  const g = new T.CylinderGeometry(0.098, 0.104, 1, 28, 12)
  const glow = { value: 0 }
  const mat = new T.MeshLambertMaterial()
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.burn = glow
    const vary = 'varying vec4 woodPt; varying float seed;\n'
    shader.vertexShader =
      vary +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      seed=float(gl_InstanceID)*1.723;
      woodPt=vec4(position,normal.y);
      float angle=atan(position.x+.0002,position.z);
      float d=position.y;
      transformed.xz*=1.+.034*cos(angle*7.+seed)+.029*sin(angle*13.+d*4.)+.016*sin(9.*d+seed);
      transformed.x+=.009*sin(5.*d+seed);
      transformed.y+=.012*sin(position.x*57.+position.z*41.+seed)+position.x*.115;
    `,
      )
    shader.fragmentShader =
      vary +
      'uniform float burn;\n' +
      `
      float barkSample(vec2 p){
        vec3 q=fract(p.xyx*vec3(.103,.113,.097));
        q+=dot(q,q.yzx+33.3);
        return fract((q.x+q.y)*q.z);
      }
      float barkGrain(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(barkSample(i),barkSample(i+vec2(1.,0.)),f.x),
          mix(barkSample(i+vec2(0.,1.)),barkSample(i+vec2(1.)),f.x),f.y);
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      vec2 p=woodPt.xz*9.8;
      float a=atan(p.y,p.x+.001);
      float ember=0.;
      if(abs(woodPt.w)>.5){
        p+=vec2(.089*sin(seed+woodPt.w),.067*cos(seed*2.));
        float radius=length(p)+.023*sin(a*5.)+.018*sin(a*3.+seed);
        float ring=fract(radius*8.+.3*barkGrain(6.*p));
        float split=abs(sin(3.5*a+seed+radius*.113));
        vec3 heart=mix(vec3(.29,.12,.048),vec3(.61,.322,.116),smoothstep(.1,.74,radius));
        heart*=.83+.18*ring+.17*barkGrain(25.*p);
        heart*=1.-.65*smoothstep(.915,1.,ring);
        heart*=1.-.7*(1.-smoothstep(.015,.077,split))*smoothstep(.51,.82,radius);
        diffuseColor.rgb=mix(heart,vec3(.076,.032,.019),smoothstep(.80,.89,radius));
      }else{
        float y=woodPt.y;
        vec2 q=vec2(a*5.+.36*sin(13.*y+a+seed),y*3.+seed);
        float grain=barkGrain(q)*.62+.25*barkGrain(q*3.7)+.13*barkGrain(q*12.);
        float coal=1.-smoothstep(.155,.36,abs(y)+.173*(grain-.5));
        vec3 bark=mix(vec3(.045,.016,.011),vec3(.245,.096,.034),grain);
        float crack=smoothstep(.55,.72,grain);
        diffuseColor.rgb=mix(bark,vec3(.021,.013,.014)*(.36+grain),coal)*(1.-crack*.72);
        ember=burn*coal*crack*(.43+.57*barkGrain(vec2(a*11.,y*12.)));
      }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      outgoingLight+=vec3(1.,.113,.004)*ember;
      #include <opaque_fragment>
    `,
        )
  }
  const logs = new T.InstancedMesh(g, mat, 4)
  const pose = new T.Object3D()
  for (const [i, [x, y, z, yaw, length]] of [
    [0, 0.156, -0.206, -0.053, 1.04],
    [0, 0.156, 0.213, 0.085, 1.02],
    [-0.188, 0.352, 0.006, 1.31, 0.98],
    [0.202, 0.349, 0.019, 1.52, 0.94],
  ].entries()) {
    pose.position.set(x, y, z)
    pose.rotation.set(0, yaw, -Math.PI / 2, 'YXZ')
    pose.scale.set(1, length, 1)
    pose.updateMatrix()
    logs.setMatrixAt(i, pose.matrix)
  }
  logs.position.set(...fireBase)
  logs.castShadow = logs.receiveShadow = true
  logs.name = 'campfire-wood'
  scene.add(logs)
  return glow
}
