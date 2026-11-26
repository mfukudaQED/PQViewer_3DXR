// Derived from pinned legacy source; see MD_OBJECTS_MANIFEST.json.
export function createObjectModel(Core){const M={state:{nextId:1}};
    const TYPES = ['sphere', 'ellipsoid', 'cylinder', 'arrow', 'box', 'plane', 'polyhedron', 'orbital'];
    const labels = {sphere:'Sphere', ellipsoid:'Ellipsoid', cylinder:'Cylinder', arrow:'Arrow', box:'Box', plane:'Plane', polyhedron:'Polyhedron', orbital:'Orbital'};
    const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
    const num = (v,d) => Number.isFinite(Number(v)) ? Number(v) : d;
    const clone = v => JSON.parse(JSON.stringify(v));
    
    const quatNorm = q => {const l=Math.hypot(q[0],q[1],q[2],q[3])||1;return q.map(v=>v/l);};
    const quatMul = (a,b) => [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
    const axisQuat = (axis,angle) => {const s=Math.sin(angle/2);return [axis[0]*s,axis[1]*s,axis[2]*s,Math.cos(angle/2)];};
    function eulerToQuat(e) {const x=e[0]*Math.PI/180,y=e[1]*Math.PI/180,z=e[2]*Math.PI/180;return quatNorm(quatMul(axisQuat([0,0,1],z),quatMul(axisQuat([0,1,0],y),axisQuat([1,0,0],x))));}
    function quatToEuler(q) {q=quatNorm(q);const sinr=2*(q[3]*q[0]+q[1]*q[2]),cosr=1-2*(q[0]*q[0]+q[1]*q[1]);const x=Math.atan2(sinr,cosr);const sinp=2*(q[3]*q[1]-q[2]*q[0]);const y=Math.abs(sinp)>=1?Math.sign(sinp)*Math.PI/2:Math.asin(sinp);const siny=2*(q[3]*q[2]+q[0]*q[1]),cosy=1-2*(q[1]*q[1]+q[2]*q[2]);return [x,y,Math.atan2(siny,cosy)].map(v=>v*180/Math.PI);}
    function pivot() {const S=Core.getViewerState&&Core.getViewerState();return S&&Array.isArray(S.manualPivot)?S.manualPivot.slice(0,3):[0,0,0];}
    function nextId() {return 'obj-'+String(M.state.nextId++).padStart(6,'0');}
    function geometry(type) {
      if(type==='sphere') return {radius:1};
      if(type==='ellipsoid') return {radii:[1,.7,.5],radius:1};
      if(type==='cylinder') return {radius:.25,length:2,capped:true};
      if(type==='arrow') return {length:2,shaftRadius:.12,headRadius:.28,headLength:.55};
      if(type==='box') return {size:[1,1,1],edgeRadius:0,radius:.8660254};
      if(type==='plane') return {width:3,height:3,subdivisions:[1,1],doubleSided:true,showGrid:false,radius:2.12132034};
      if(type==='polyhedron') return {preset:'tetrahedron',vertices:[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]],faces:[[0,2,1],[0,1,3],[0,3,2],[1,2,3]],showFaces:true,showEdges:true,edgeColor:[.1,.1,.1,1],edgeWidth:1.5,radius:1.7320508};
      return {orbitalType:'s',n:1,l:0,m:0,radialScale:1,resolution:[48,24],isoThreshold:.05,positiveColor:[.2,.45,1,.72],negativeColor:[1,.25,.2,.72],source:'analytic',radius:1};
    }
    function make(type, options) {
      options=options||{}; if(!TYPES.includes(type)) throw new Error('Unsupported object type: '+type);
      const id=options.id||nextId(), g=geometry(type), p=Array.isArray(options.position)?options.position:pivot();
      return {id,type,name:String(options.name||labels[type]+' '+id.slice(-6)),visible:options.visible!==false,locked:!!options.locked,selected:false,transform:{position:p.map((v)=>num(v,0)).slice(0,3),rotation:[0,0,0,1],scale:[1,1,1]},appearance:{color:[.2,.6,1,1],opacity:1,roughness:.65,specular:.15,outline:false,outlineColor:[1,.6,0,1]},geometry:g,metadata:{createdBy:'PQCA.Objects',createdAt:Date.now()}};
    }
    function polyPreset(name){if(name==='octahedron')return{vertices:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],faces:[[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]]};if(name==='cube')return{vertices:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],faces:[[0,1,2,3],[4,7,6,5],[0,4,5,1],[1,5,6,2],[2,6,7,3],[4,0,3,7]]};if(name==='icosahedron'){const t=(1+Math.sqrt(5))/2;return{vertices:[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]],faces:[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]};}return{vertices:[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]],faces:[[0,2,1],[0,1,3],[0,3,2],[1,2,3]]};}
    function normalize(raw) {
      if(!raw||!TYPES.includes(raw.type)) throw new Error('Unsupported object type.');
      const o=make(raw.type,{id:raw.id,name:raw.name,position:raw.transform&&raw.transform.position,visible:raw.visible,locked:raw.locked});
      o.transform.rotation=quatNorm(raw.transform&&Array.isArray(raw.transform.rotation)?raw.transform.rotation.slice(0,4).map((v,i)=>num(v,i===3?1:0)):[0,0,0,1]);
      o.transform.scale=(raw.transform&&Array.isArray(raw.transform.scale)?raw.transform.scale:[1,1,1]).slice(0,3).map(v=>Math.max(1e-5,Math.abs(num(v,1))));
      const a=raw.appearance||{}; if(Array.isArray(a.color))o.appearance.color=[clamp(num(a.color[0],.2),0,1),clamp(num(a.color[1],.6),0,1),clamp(num(a.color[2],1),0,1),1];o.appearance.opacity=clamp(num(a.opacity,1),0,1);
      const g=raw.geometry||{};
      if(o.type==='sphere')o.geometry.radius=Math.max(1e-5,num(g.radius,1));
      if(o.type==='ellipsoid'){o.geometry.radii=(Array.isArray(g.radii)?g.radii:[1,.7,.5]).slice(0,3).map(v=>Math.max(1e-5,num(v,1)));o.geometry.radius=Math.max(...o.geometry.radii);}
      if(o.type==='cylinder'){o.geometry.radius=Math.max(1e-5,num(g.radius,.25));o.geometry.length=Math.max(1e-5,num(g.length,2));o.geometry.capped=g.capped!==false;}
      if(o.type==='arrow'){o.geometry.length=Math.max(1e-5,num(g.length,2));o.geometry.shaftRadius=Math.max(1e-5,num(g.shaftRadius,.12));o.geometry.headRadius=Math.max(1e-5,num(g.headRadius,.28));o.geometry.headLength=clamp(num(g.headLength,.55),1e-5,o.geometry.length);o.geometry.radius=Math.max(o.geometry.headRadius,o.geometry.length*.5);}
      if(o.type==='box'){o.geometry.size=(Array.isArray(g.size)?g.size:[1,1,1]).slice(0,3).map(v=>Math.max(1e-5,num(v,1)));o.geometry.edgeRadius=Math.max(0,num(g.edgeRadius,0));o.geometry.radius=.5*Math.hypot(...o.geometry.size);}
      if(o.type==='plane'){o.geometry.width=Math.max(1e-5,num(g.width,3));o.geometry.height=Math.max(1e-5,num(g.height,3));o.geometry.subdivisions=(Array.isArray(g.subdivisions)?g.subdivisions:[1,1]).slice(0,2).map(v=>Math.max(1,Math.min(64,Math.round(num(v,1)))));o.geometry.doubleSided=g.doubleSided!==false;o.geometry.showGrid=!!g.showGrid;o.geometry.radius=.5*Math.hypot(o.geometry.width,o.geometry.height);}
      if(o.type==='polyhedron'){const preset=polyPreset(g.preset||'tetrahedron');o.geometry.preset=g.preset||'custom';o.geometry.vertices=(Array.isArray(g.vertices)&&g.vertices.length>=4?g.vertices:preset.vertices).map(v=>v.slice(0,3).map(x=>num(x,0)));o.geometry.faces=(Array.isArray(g.faces)&&g.faces.length?g.faces:preset.faces).map(f=>f.map(x=>Math.round(num(x,-1)))).filter(f=>f.length>=3&&f.every(i=>i>=0&&i<o.geometry.vertices.length));o.geometry.showFaces=g.showFaces!==false;o.geometry.showEdges=g.showEdges!==false;o.geometry.edgeColor=Array.isArray(g.edgeColor)?g.edgeColor.slice(0,4):[.1,.1,.1,1];o.geometry.edgeWidth=Math.max(.5,num(g.edgeWidth,1.5));o.geometry.radius=Math.max(...o.geometry.vertices.map(v=>Math.hypot(...v)),1e-5);}
      if(o.type==='orbital'){const allowed=['s','px','py','pz','dz2','dx2y2','dxy'];o.geometry.orbitalType=allowed.includes(g.orbitalType)?g.orbitalType:'s';o.geometry.n=Math.max(1,Math.min(6,Math.round(num(g.n,1))));o.geometry.l=Math.max(0,Math.min(2,Math.round(num(g.l,o.geometry.orbitalType==='s'?0:o.geometry.orbitalType.startsWith('p')?1:2))));o.geometry.m=Math.max(-o.geometry.l,Math.min(o.geometry.l,Math.round(num(g.m,0))));o.geometry.radialScale=Math.max(.05,Math.min(20,num(g.radialScale,1)));const rr=Array.isArray(g.resolution)?g.resolution:[48,24];o.geometry.resolution=[Math.max(12,Math.min(128,Math.round(num(rr[0],48)))),Math.max(8,Math.min(64,Math.round(num(rr[1],24))))];o.geometry.isoThreshold=Math.max(0,Math.min(.8,num(g.isoThreshold,.05)));o.geometry.positiveColor=Array.isArray(g.positiveColor)?g.positiveColor.slice(0,4):[.2,.45,1,.72];o.geometry.negativeColor=Array.isArray(g.negativeColor)?g.negativeColor.slice(0,4):[1,.25,.2,.72];o.geometry.source='analytic';o.geometry.radius=o.geometry.radialScale*o.geometry.n;}
      return o;
    }

return {make,normalize,TYPES};}
export function createObjectRenderer(Core,items){
 const raw=Core.getGL(),M={state:{get items(){return items();}},renderer:{}};
 const owned={Buffer:new Set(),VertexArray:new Set(),Program:new Set(),Shader:new Set()},created={Buffer:0,VertexArray:0,Program:0,Shader:0},deleted={...created};
 const gl=new Proxy(raw,{get(t,k){const m=/^(create|delete)(Buffer|VertexArray|Program|Shader)$/.exec(String(k));if(m)return (...args)=>{const r=t[k](...args),set=owned[m[2]];if(m[1]==="create"&&r){set.add(r);created[m[2]]++;}else if(m[1]==="delete"&&set.delete(args[0]))deleted[m[2]]++;return r;};const v=t[k];return typeof v==="function"?v.bind(t):v;}});
 const initialVAO=gl.getParameter(gl.VERTEX_ARRAY_BINDING),initialBuffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    const vertexSource = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
uniform mat4 uView;
uniform mat4 uProj;
uniform vec3 uCenter;
uniform vec4 uQuat;
uniform vec3 uScale;
uniform vec3 uLocalOffset;
out vec3 vNormal;
out vec3 vViewPosition;
vec3 rotateQ(vec4 q, vec3 v){return v+2.0*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){
  vec3 localPosition=aPosition*uScale+uLocalOffset;
  vec3 worldPosition=uCenter+rotateQ(uQuat,localPosition);
  vec3 safeScale=max(abs(uScale),vec3(0.00001));
  vec3 worldNormal=normalize(rotateQ(uQuat,aNormal/safeScale));
  vec4 viewPosition=uView*vec4(worldPosition,1.0);
  vViewPosition=viewPosition.xyz;
  vNormal=normalize(mat3(uView)*worldNormal);
  gl_Position=uProj*viewPosition;
}`;
    const fragmentSource = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vViewPosition;
uniform vec4 uColor;
uniform float uSelected;
uniform vec3 uBg;
uniform bool uDepthCueing;
uniform float uCueNear;
uniform float uCueFar;
out vec4 outColor;
void main(){
  vec3 n=normalize(vNormal);
  vec3 light=normalize(vec3(0.25,0.45,0.86));
  float diffuse=max(dot(n,light),0.0);
  float specular=pow(max(dot(reflect(-light,n),normalize(-vViewPosition)),0.0),20.0)*0.12;
  vec3 color=uColor.rgb*(0.36+0.58*diffuse)+vec3(specular);
  if(uSelected>1.5)color=vec3(1.0,0.72,0.04);else if(uSelected>0.5)color=mix(max(color,vec3(0.16)),vec3(1.0,0.68,0.02),0.72);
  if(uDepthCueing){float cue=smoothstep(uCueNear,uCueFar,-vViewPosition.z);color=mix(color,uBg,cue*0.5);}
  outColor=vec4(color,uColor.a);
}`;
    function compile(type,source,label){
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(shader)||'Unknown error';gl.deleteShader(shader);throw new Error(label+': '+log);}return shader;
    }
    let program;
    try{
      const vertex=compile(gl.VERTEX_SHADER,vertexSource,'mesh vertex shader');
      const fragment=compile(gl.FRAGMENT_SHADER,fragmentSource,'mesh fragment shader');
      program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);gl.deleteShader(vertex);gl.deleteShader(fragment);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('mesh program: '+(gl.getProgramInfoLog(program)||'Unknown link error'));
    }catch(error){throw error;}

    function createMesh(positions,normals,indices){
      const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      const positionBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,positionBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(positions),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
      const normalBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,normalBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);
      const indexBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
      gl.bindVertexArray(null);return {vao,count:indices.length};
    }
    function sphereMesh(latitudes,longitudes){
      const p=[],n=[],idx=[];
      for(let i=0;i<=latitudes;i++){const theta=Math.PI*i/latitudes,st=Math.sin(theta),ct=Math.cos(theta);for(let j=0;j<=longitudes;j++){const phi=2*Math.PI*j/longitudes,x=st*Math.cos(phi),y=st*Math.sin(phi),z=ct;p.push(x,y,z);n.push(x,y,z);}}
      for(let i=0;i<latitudes;i++)for(let j=0;j<longitudes;j++){const a=i*(longitudes+1)+j,b=a+longitudes+1;idx.push(a,b,a+1,b,b+1,a+1);}return createMesh(p,n,idx);
    }
    function cylinderMesh(segments){
      const p=[],n=[],idx=[];
      for(let j=0;j<=segments;j++){const a=2*Math.PI*j/segments,x=Math.cos(a),y=Math.sin(a);p.push(x,y,-1,x,y,1);n.push(x,y,0,x,y,0);}
      for(let j=0;j<segments;j++){const a=2*j,b=a+2;idx.push(a,b,a+1,b,b+1,a+1);}
      let base=p.length/3;p.push(0,0,-1);n.push(0,0,-1);for(let j=0;j<=segments;j++){const a=2*Math.PI*j/segments;p.push(Math.cos(a),Math.sin(a),-1);n.push(0,0,-1);}for(let j=0;j<segments;j++)idx.push(base,base+j+2,base+j+1);
      base=p.length/3;p.push(0,0,1);n.push(0,0,1);for(let j=0;j<=segments;j++){const a=2*Math.PI*j/segments;p.push(Math.cos(a),Math.sin(a),1);n.push(0,0,1);}for(let j=0;j<segments;j++)idx.push(base,base+j+1,base+j+2);
      return createMesh(p,n,idx);
    }
    function coneMesh(segments){
      const p=[],n=[],idx=[],slope=1/2;
      for(let j=0;j<=segments;j++){const a=2*Math.PI*j/segments,x=Math.cos(a),y=Math.sin(a);p.push(x,y,-1,0,0,1);const l=Math.hypot(x,y,slope);n.push(x/l,y/l,slope/l,x/l,y/l,slope/l);}
      for(let j=0;j<segments;j++){const a=2*j,b=a+2;idx.push(a,b,a+1,b,b+1,a+1);}
      const base=p.length/3;p.push(0,0,-1);n.push(0,0,-1);for(let j=0;j<=segments;j++){const a=2*Math.PI*j/segments;p.push(Math.cos(a),Math.sin(a),-1);n.push(0,0,-1);}for(let j=0;j<segments;j++)idx.push(base,base+j+2,base+j+1);return createMesh(p,n,idx);
    }
    function boxMesh(){
      const p=[],n=[],idx=[];const faces=[[[1,0,0],[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]]],[[-1,0,0],[[-1,1,-1],[-1,-1,-1],[-1,-1,1],[-1,1,1]]],[[0,1,0],[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]],[[0,-1,0],[[1,-1,-1],[-1,-1,-1],[-1,-1,1],[1,-1,1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[[0,0,-1],[[-1,1,-1],[1,1,-1],[1,-1,-1],[-1,-1,-1]]]];
      faces.forEach(face=>{const base=p.length/3;face[1].forEach(v=>{p.push(...v);n.push(...face[0]);});idx.push(base,base+1,base+2,base,base+2,base+3);});return createMesh(p,n,idx);
    }
    const meshes={sphere:sphereMesh(20,28),cylinder:cylinderMesh(32),cone:coneMesh(32),box:boxMesh()};
    function set3(name,value){gl.uniform3fv(gl.getUniformLocation(program,name),value);}
    function draw(mesh,center,quat,scale,offset,color,selected){set3('uCenter',center);gl.uniform4fv(gl.getUniformLocation(program,'uQuat'),quat);set3('uLocalOffset',offset);gl.bindVertexArray(mesh.vao);gl.disable(gl.CULL_FACE);gl.depthMask(true);set3('uScale',scale);gl.uniform4fv(gl.getUniformLocation(program,'uColor'),color);gl.uniform1f(gl.getUniformLocation(program,'uSelected'),selected?1:0);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);if(selected){gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.depthMask(false);set3('uScale',scale.map(value=>Math.max(.00001,value*1.075)));gl.uniform4f(gl.getUniformLocation(program,'uColor'),1,.72,.04,1);gl.uniform1f(gl.getUniformLocation(program,'uSelected'),2);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_SHORT,0);gl.depthMask(true);gl.disable(gl.CULL_FACE);}}
    M.renderer.draw=function(drawGL,view,projection,drawCanvas,viewerState,environment){
      if(drawGL!==gl)return;const visible=M.state.items.filter(object=>object.visible);if(!visible.length)return;
      const oldProgram=gl.getParameter(gl.CURRENT_PROGRAM),oldVAO=gl.getParameter(gl.VERTEX_ARRAY_BINDING),oldDepthMask=gl.getParameter(gl.DEPTH_WRITEMASK);const blend=gl.isEnabled(gl.BLEND),depth=gl.isEnabled(gl.DEPTH_TEST),cull=gl.isEnabled(gl.CULL_FACE);
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true);gl.useProgram(program);
      gl.uniformMatrix4fv(gl.getUniformLocation(program,'uView'),false,new Float32Array(view));gl.uniformMatrix4fv(gl.getUniformLocation(program,'uProj'),false,new Float32Array(projection));const bg=environment&&environment.bg||[1,1,1];gl.uniform3f(gl.getUniformLocation(program,'uBg'),bg[0],bg[1],bg[2]);gl.uniform1i(gl.getUniformLocation(program,'uDepthCueing'),viewerState&&viewerState.config&&viewerState.config.depthCueing?1:0);gl.uniform1f(gl.getUniformLocation(program,'uCueNear'),environment&&environment.cueNear||0.1);gl.uniform1f(gl.getUniformLocation(program,'uCueFar'),environment&&environment.cueFar||100);
      for(const object of visible){const s=object.transform.scale,g=object.geometry,c=object.appearance.color.slice();c[3]=object.appearance.opacity;const q=object.transform.rotation,center=object.transform.position,selected=object.selected;
        if(object.type==='sphere')draw(meshes.sphere,center,q,[g.radius*s[0],g.radius*s[1],g.radius*s[2]],[0,0,0],c,selected);
        else if(object.type==='ellipsoid')draw(meshes.sphere,center,q,g.radii.map((v,i)=>v*s[i]),[0,0,0],c,selected);
        else if(object.type==='cylinder')draw(meshes.cylinder,center,q,[g.radius*s[0],g.radius*s[1],g.length*0.5*s[2]],[0,0,0],c,selected);
        else if(object.type==='box')draw(meshes.box,center,q,g.size.map((v,i)=>v*0.5*s[i]),[0,0,0],c,selected);
        else if(object.type==='arrow'){const length=g.length*s[2],headLength=Math.min(g.headLength*s[2],length),shaftLength=Math.max(length-headLength,0.0001);draw(meshes.cylinder,center,q,[g.shaftRadius*s[0],g.shaftRadius*s[1],shaftLength*0.5],[0,0,-headLength*0.5],c,selected);draw(meshes.cone,center,q,[g.headRadius*s[0],g.headRadius*s[1],headLength*0.5],[0,0,length*0.5-headLength*0.5],c,selected);}
      }
      gl.bindVertexArray(oldVAO);gl.useProgram(oldProgram);gl.depthMask(oldDepthMask);if(!blend)gl.disable(gl.BLEND);if(!depth)gl.disable(gl.DEPTH_TEST);if(cull)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE);
    };

const cache3=new Map(),cache4=new Map();
{const cache=cache3;
function key(o){return o.type+':'+JSON.stringify(o.geometry);}
function qrot(q,v){return [v[0]+2*(q[1]*(q[0]*v[1]-q[1]*v[0]+q[3]*v[2])-q[2]*(q[2]*v[0]-q[0]*v[2]+q[3]*v[1])),v[1]+2*(q[2]*(q[1]*v[2]-q[2]*v[1]+q[3]*v[0])-q[0]*(q[0]*v[1]-q[1]*v[0]+q[3]*v[2])),v[2]+2*(q[0]*(q[2]*v[0]-q[0]*v[2]+q[3]*v[1])-q[1]*(q[1]*v[2]-q[2]*v[1]+q[3]*v[0]))];}
function triangulate(face){const out=[];for(let i=1;i+1<face.length;i++)out.push(face[0],face[i],face[i+1]);return out;}
function build(o){const k=key(o);if(cache.has(k))return cache.get(k);let vertices=[],indices=[],edges=[];if(o.type==='plane'){const g=o.geometry,w=g.width/2,h=g.height/2;vertices=[-w,-h,0,w,-h,0,w,h,0,-w,h,0];indices=[0,1,2,0,2,3];edges=[0,1,1,2,2,3,3,0];if(g.showGrid){const nx=g.subdivisions[0],ny=g.subdivisions[1];for(let i=1;i<nx;i++){const x=-w+g.width*i/nx,base=vertices.length/3;vertices.push(x,-h,0,x,h,0);edges.push(base,base+1);}for(let j=1;j<ny;j++){const y=-h+g.height*j/ny,base=vertices.length/3;vertices.push(-w,y,0,w,y,0);edges.push(base,base+1);}}}else{vertices=o.geometry.vertices.flat();for(const f of o.geometry.faces)indices.push(...triangulate(f));const seen=new Set();for(const f of o.geometry.faces)for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length],ek=Math.min(a,b)+','+Math.max(a,b);if(!seen.has(ek)){seen.add(ek);edges.push(a,b);}}}
const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);gl.bindVertexArray(null);const eb=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(edges),gl.STATIC_DRAW);const m={vao,vb,ib,eb,triCount:indices.length,edgeCount:edges.length};cache.set(k,m);return m;}
const vs=`#version 300 es\nlayout(location=0)in vec3 p;uniform mat4 V,P;uniform vec3 C,S;uniform vec4 Q;void main(){vec3 v=p*S;v=v+2.0*cross(Q.xyz,cross(Q.xyz,v)+Q.w*v);gl_Position=P*V*vec4(C+v,1.0);}`;
const fs=`#version 300 es\nprecision highp float;uniform vec4 color;out vec4 outColor;void main(){outColor=color;}`;function sh(t,x){const a=gl.createShader(t);gl.shaderSource(a,x);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));return a;}const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
const previous=M.renderer.draw;M.renderer.draw=function(g,V,P,c,S,env){previous.apply(this,arguments);const list=M.state.items.filter(o=>o.visible&&(o.type==='plane'||o.type==='polyhedron'));if(!list.length)return;const eye=env&&env.eye||Core.cameraEye(),f=Core.cameraBasis().f;list.sort((a,b)=>{const da=(a.transform.position[0]-eye[0])*f[0]+(a.transform.position[1]-eye[1])*f[1]+(a.transform.position[2]-eye[2])*f[2],db=(b.transform.position[0]-eye[0])*f[0]+(b.transform.position[1]-eye[1])*f[1]+(b.transform.position[2]-eye[2])*f[2];return (a.appearance.opacity<1||b.appearance.opacity<1)?db-da:da-db;});const op=gl.getParameter(gl.CURRENT_PROGRAM),ov=gl.getParameter(gl.VERTEX_ARRAY_BINDING),blend=gl.isEnabled(gl.BLEND),cull=gl.isEnabled(gl.CULL_FACE);gl.useProgram(pr);gl.uniformMatrix4fv(gl.getUniformLocation(pr,'V'),false,new Float32Array(V));gl.uniformMatrix4fv(gl.getUniformLocation(pr,'P'),false,new Float32Array(P));gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);for(const o of list){const m=build(o),sc=o.transform.scale,col=o.appearance.color.slice();col[3]=o.appearance.opacity;gl.uniform3fv(gl.getUniformLocation(pr,'C'),o.transform.position);gl.uniform3fv(gl.getUniformLocation(pr,'S'),sc);gl.uniform4fv(gl.getUniformLocation(pr,'Q'),o.transform.rotation);gl.uniform4fv(gl.getUniformLocation(pr,'color'),col);if(o.type==='plane'&&o.geometry.doubleSided)gl.disable(gl.CULL_FACE);else gl.enable(gl.CULL_FACE);if(o.geometry.showFaces!==false){gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.depthMask(col[3]>=.999);gl.drawElements(gl.TRIANGLES,m.triCount,gl.UNSIGNED_SHORT,0);}if(o.geometry.showEdges||o.geometry.showGrid){gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.eb);const ec=o.geometry.edgeColor||[.1,.1,.1,1];gl.uniform4fv(gl.getUniformLocation(pr,'color'),ec);gl.lineWidth(Math.min(gl.getParameter(gl.ALIASED_LINE_WIDTH_RANGE)[1],o.geometry.edgeWidth||1));gl.depthMask(true);gl.drawElements(gl.LINES,m.edgeCount,gl.UNSIGNED_SHORT,0);}if(o.selected){gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.eb);gl.uniform4f(gl.getUniformLocation(pr,'color'),1,.62,.03,1);gl.lineWidth(Math.min(gl.getParameter(gl.ALIASED_LINE_WIDTH_RANGE)[1],Math.max(3,(o.geometry.edgeWidth||1)+2)));gl.depthMask(false);gl.drawElements(gl.LINES,m.edgeCount,gl.UNSIGNED_SHORT,0);if(o.type==='plane'){gl.disable(gl.CULL_FACE);gl.uniform3fv(gl.getUniformLocation(pr,'S'),[sc[0]*1.035,sc[1]*1.035,sc[2]]);gl.uniform4f(gl.getUniformLocation(pr,'color'),1,.62,.03,.98);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.drawElements(gl.TRIANGLES,m.triCount,gl.UNSIGNED_SHORT,0);gl.uniform3fv(gl.getUniformLocation(pr,'S'),sc);}else if(o.type==='polyhedron'&&o.geometry.showFaces!==false){gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.uniform3fv(gl.getUniformLocation(pr,'S'),sc.map(v=>v*1.06));gl.uniform4f(gl.getUniformLocation(pr,'color'),1,.62,.03,.95);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.drawElements(gl.TRIANGLES,m.triCount,gl.UNSIGNED_SHORT,0);gl.uniform3fv(gl.getUniformLocation(pr,'S'),sc);}}}gl.depthMask(true);gl.bindVertexArray(ov);gl.useProgram(op);if(!blend)gl.disable(gl.BLEND);if(cull)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE);};
}
{const cache=cache4,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
    function angular(type,x,y,z){
      if(type==='s')return 1;
      if(type==='px')return x;
      if(type==='py')return y;
      if(type==='pz')return z;
      if(type==='dz2')return .5*(3*z*z-1);
      if(type==='dx2y2')return x*x-y*y;
      if(type==='dxy')return 2*x*y;
      return 1;
    }
    function geometryKey(g){return JSON.stringify([g.orbitalType,g.n,g.l,g.m,g.radialScale,g.resolution,g.isoThreshold]);}
    function generate(g){
      const key=geometryKey(g);if(cache.has(key))return cache.get(key);
      const lon=clamp(Math.round(g.resolution[0]),12,128),lat=clamp(Math.round(g.resolution[1]),8,64);
      const positions=[],normals=[],signs=[];const threshold=clamp(g.isoThreshold,0,.8),extent=g.radialScale*g.n;
      for(let i=0;i<=lat;i++){
        const th=Math.PI*i/lat,st=Math.sin(th),ct=Math.cos(th);
        for(let j=0;j<=lon;j++){
          const ph=2*Math.PI*j/lon,x=st*Math.cos(ph),y=st*Math.sin(ph),z=ct,A=angular(g.orbitalType,x,y,z);
          const amp=Math.max(0,Math.abs(A)-threshold)/Math.max(1e-6,1-threshold);
          const radial=extent*(.025+.975*amp);positions.push(x*radial,y*radial,z*radial);normals.push(x,y,z);signs.push(A>=0?1:-1);
        }
      }
      const positive=[],negative=[];
      for(let i=0;i<lat;i++)for(let j=0;j<lon;j++){
        const a=i*(lon+1)+j,b=a+lon+1,tris=[[a,b,a+1],[b,b+1,a+1]];
        for(const tri of tris){const sum=signs[tri[0]]+signs[tri[1]]+signs[tri[2]];(sum>=0?positive:negative).push(...tri);}
      }
      function make(indices){const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(positions),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);const nb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,0,0);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,count:indices.length,vb,nb,ib};}
      const mesh={positive:make(positive),negative:make(negative),radius:extent,vertexCount:positions.length/3};cache.set(key,mesh);return mesh;
    }
    const vs=`#version 300 es\nlayout(location=0)in vec3 p;layout(location=1)in vec3 n;uniform mat4 V,P;uniform vec3 C,S;uniform vec4 Q;out vec3 N;out vec3 VP;vec3 qr(vec3 v){return v+2.0*cross(Q.xyz,cross(Q.xyz,v)+Q.w*v);}void main(){vec3 w=C+qr(p*S);vec4 q=V*vec4(w,1);VP=q.xyz;N=normalize(mat3(V)*qr(n/max(abs(S),vec3(.00001))));gl_Position=P*q;}`;
    const fs=`#version 300 es\nprecision highp float;in vec3 N;in vec3 VP;uniform vec4 color;uniform float selected;out vec4 outColor;void main(){vec3 n=normalize(N),l=normalize(vec3(.25,.45,.86));float d=max(dot(n,l),0.0),sp=pow(max(dot(reflect(-l,n),normalize(-VP)),0.0),20.0)*.12;float back=max(dot(-n,l),0.0);vec3 c=color.rgb*(.72+.24*d+.10*back)+vec3(sp*.08);c=min(c,vec3(1.0));outColor=vec4(c,color.a);}`;
    function compile(t,x){const sh=gl.createShader(t);gl.shaderSource(sh,x);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
    const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const previous=M.renderer.draw;
    M.renderer.draw=function(drawGL,V,P,drawCanvas,state,env){
      previous.apply(this,arguments);if(drawGL!==gl)return;
      const objects=M.state.items.filter(o=>o.visible&&o.type==='orbital');if(!objects.length)return;
      const oldP=gl.getParameter(gl.CURRENT_PROGRAM),oldV=gl.getParameter(gl.VERTEX_ARRAY_BINDING),oldDepth=gl.getParameter(gl.DEPTH_WRITEMASK),blend=gl.isEnabled(gl.BLEND),cull=gl.isEnabled(gl.CULL_FACE);
      gl.useProgram(program);gl.uniformMatrix4fv(gl.getUniformLocation(program,'V'),false,new Float32Array(V));gl.uniformMatrix4fv(gl.getUniformLocation(program,'P'),false,new Float32Array(P));gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.CULL_FACE);
      const eye=env&&env.eye||Core.cameraEye(),f=Core.cameraBasis().f;objects.sort((a,b)=>{const da=(a.transform.position[0]-eye[0])*f[0]+(a.transform.position[1]-eye[1])*f[1]+(a.transform.position[2]-eye[2])*f[2],db=(b.transform.position[0]-eye[0])*f[0]+(b.transform.position[1]-eye[1])*f[1]+(b.transform.position[2]-eye[2])*f[2];return db-da;});
      for(const o of objects){const mesh=generate(o.geometry);gl.uniform3fv(gl.getUniformLocation(program,'C'),o.transform.position);gl.uniform3fv(gl.getUniformLocation(program,'S'),o.transform.scale);gl.uniform4fv(gl.getUniformLocation(program,'Q'),o.transform.rotation);gl.uniform1f(gl.getUniformLocation(program,'selected'),o.selected?1:0);for(const part of ['positive','negative']){const m=mesh[part];if(!m.count)continue;const col=(part==='positive'?o.geometry.positiveColor:o.geometry.negativeColor).slice();col[3]*=o.appearance.opacity;gl.uniform4fv(gl.getUniformLocation(program,'color'),col);gl.depthMask(col[3]>=.999);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);}if(o.selected){gl.uniform1f(gl.getUniformLocation(program,'selected'),1);gl.uniform3fv(gl.getUniformLocation(program,'S'),o.transform.scale.map(v=>v*1.055));gl.uniform4f(gl.getUniformLocation(program,'color'),1,.62,.03,.82);gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.depthMask(false);for(const part of ['positive','negative']){const m=mesh[part];if(m.count){gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);}}gl.disable(gl.CULL_FACE);}}
      gl.depthMask(oldDepth);gl.bindVertexArray(oldV);gl.useProgram(oldP);if(!blend)gl.disable(gl.BLEND);if(cull)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE);
    };

}
gl.bindVertexArray(initialVAO);gl.bindBuffer(gl.ARRAY_BUFFER,initialBuffer);
for(const sh of [...owned.Shader])gl.deleteShader(sh);
let disposed=false,draws=0;
const drop=m=>{if(!m)return;for(const k of ["vb","nb","ib","eb"])if(m[k])gl.deleteBuffer(m[k]);if(m.vao)gl.deleteVertexArray(m.vao);};
const trim=()=>{const a=items(),keys3=new Set(a.filter(o=>o.type==="plane"||o.type==="polyhedron").map(o=>o.type+":"+JSON.stringify(o.geometry))),keys4=new Set(a.filter(o=>o.type==="orbital").map(o=>JSON.stringify([o.geometry.orbitalType,o.geometry.n,o.geometry.l,o.geometry.m,o.geometry.radialScale,o.geometry.resolution,o.geometry.isoThreshold])));for(const [k,v] of cache3)if(!keys3.has(k)){drop(v);cache3.delete(k);}for(const [k,v] of cache4)if(!keys4.has(k)){drop(v.positive);drop(v.negative);cache4.delete(k);}};
return {draw(g,V,P,c,S,env){if(disposed||g!==raw||raw.isContextLost())return;const old={vao:gl.getParameter(gl.VERTEX_ARRAY_BINDING),buf:gl.getParameter(gl.ARRAY_BUFFER_BINDING),program:gl.getParameter(gl.CURRENT_PROGRAM),depth:gl.isEnabled(gl.DEPTH_TEST),blend:gl.isEnabled(gl.BLEND),cull:gl.isEnabled(gl.CULL_FACE),face:gl.getParameter(gl.CULL_FACE_MODE),mask:gl.getParameter(gl.DEPTH_WRITEMASK),line:gl.getParameter(gl.LINE_WIDTH),blendFactors:[gl.getParameter(gl.BLEND_SRC_RGB),gl.getParameter(gl.BLEND_DST_RGB),gl.getParameter(gl.BLEND_SRC_ALPHA),gl.getParameter(gl.BLEND_DST_ALPHA)]};try{trim();M.renderer.draw(gl,V,P,c,S,env);draws++;}finally{gl.bindVertexArray(old.vao);gl.bindBuffer(gl.ARRAY_BUFFER,old.buf);gl.useProgram(old.program);gl.depthMask(old.mask);gl.cullFace(old.face);gl.lineWidth(old.line);gl.blendFuncSeparate(...old.blendFactors);for(const [k,v] of [[gl.DEPTH_TEST,old.depth],[gl.BLEND,old.blend],[gl.CULL_FACE,old.cull]])v?gl.enable(k):gl.disable(k);}},dispose(){if(disposed)return;disposed=true;for(const k of Object.keys(owned))for(const v of [...owned[k]])gl["delete"+k](v);cache3.clear();cache4.clear();},diagnostics(){return {draws,created:{...created},deleted:{...deleted},live:Object.fromEntries(Object.entries(owned).map(([k,v])=>[k,v.size])),meshCache:cache3.size,orbitalCache:cache4.size};}};}
