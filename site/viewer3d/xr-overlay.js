// SPDX-License-Identifier: MPL-2.0
import {panel,worldPoint} from "./xr-session.js";

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const viewPoint=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);
const labelId=a=>JSON.stringify([a.physical?"physical":"atom",a.text,a.color||""]);
const subscript=s=>String(s).replace(/[0-9]/g,c=>"₀₁₂₃₄₅₆₇₈₉"[+c]);
function quad(out,x,y,z,w,h,u0=0,v0=0,u1=1,v1=1){
  const a=[x,y,z,u0,v1],b=[x+w,y,z,u1,v1],c=[x+w,y+h,z,u1,v0],d=[x,y+h,z,u0,v0];
  out.push(...a,...b,...c,...a,...c,...d);
}
export function createXROverlay(gl){
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e);}return s;};
  const vs=shader(gl.VERTEX_SHADER,`#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec2 uv;
  uniform mat4 view,proj;out vec2 tex;
  void main(){gl_Position=proj*view*vec4(p,1.);tex=uv;}`);
  const fs=shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision mediump float;in vec2 tex;uniform sampler2D image;uniform bool textured;uniform vec4 tint;out vec4 color;
  void main(){color=textured?texture(image,tex)*tint:tint;if(color.a<.02)discard;}`);
  const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){const e=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw Error(e);}
  const loc=Object.fromEntries(["view","proj","image","textured","tint"].map(k=>[k,gl.getUniformLocation(program,k)]));
  const vao=gl.createVertexArray(),buffer=gl.createBuffer(),panelTexture=gl.createTexture(),labelTexture=gl.createTexture();
  const panelCanvas=document.createElement("canvas"),atlas=document.createElement("canvas");
  panelCanvas.width=512;panelCanvas.height=256;atlas.width=2048;atlas.height=2048;
  let panelKey="",labelKey="",labelUV=new Map();
  const reciprocalTextures=new Map();
  function upload(texture,canvas){
    gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  }
  function updatePanel(scale,selected){
    const key=scale.toFixed(2)+"|"+selected;if(key===panelKey)return;panelKey=key;
    const c=panelCanvas.getContext("2d");
    c.clearRect(0,0,512,256);c.fillStyle="#17212f";c.fillRect(0,0,512,256);c.strokeStyle="#9baaba";c.lineWidth=4;c.strokeRect(2,2,508,252);
    c.fillStyle="#f5f7fa";c.font="bold 27px sans-serif";c.fillText("WebXR",20,40);c.font="23px sans-serif";
    c.fillText("Selected atom: "+selected,20,86);c.fillText("Scale: "+scale.toFixed(2)+"×",20,122);
    c.fillStyle="#455568";c.fillRect(8,182,268,66);c.fillStyle="#713d46";c.fillRect(284,182,220,66);
    c.fillStyle="#fff";c.font="bold 26px sans-serif";c.fillText("Reset",88,224);c.fillText("Exit VR",350,224);
    upload(panelTexture,panelCanvas);
  }
  function updateLabels(labels,font,color,mode){
    const entries=[...new Map(labels.map(a=>[labelId(a),a])).values()].slice(0,801);
    const key=JSON.stringify([entries.map(labelId),font,color,mode]);if(key===labelKey)return;labelKey=key;
    const c=atlas.getContext("2d");c.clearRect(0,0,2048,2048);labelUV=new Map();
    c.textAlign="center";c.textBaseline="middle";c.font="bold 24px "+font;c.lineJoin="round";c.lineWidth=3;c.strokeStyle="#fff";c.fillStyle=color;
    entries.forEach((a,i)=>{
      const x=(i%16)*128,y=Math.floor(i/16)*40;
      const text=mode==="both"&&!a.physical?a.symbol+subscript(a.index):a.text;
      c.fillStyle=a.color||color;
      c.strokeText(text,x+64,y+20,120);c.fillText(text,x+64,y+20,120);
      labelUV.set(labelId(a),[x/2048,y/2048,(x+128)/2048,(y+40)/2048]);
    });
    upload(labelTexture,atlas);
  }
  function batch(vertices,view,proj,texture,mode,tint){
    if(!vertices.length)return;
    gl.uniformMatrix4fv(loc.view,false,view);gl.uniformMatrix4fv(loc.proj,false,proj);gl.uniform4fv(loc.tint,tint);
    gl.uniform1i(loc.textured,texture?1:0);if(texture)gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);gl.drawArrays(mode,0,vertices.length/5);
  }
  function draw(V,{labels=[],font="sans-serif",color="#111",mode="symbol",selected="None",scienceLines=[],reciprocal=[]}={}){
    const old={program:gl.getParameter(gl.CURRENT_PROGRAM),vao:gl.getParameter(gl.VERTEX_ARRAY_BINDING),buffer:gl.getParameter(gl.ARRAY_BUFFER_BINDING),active:gl.getParameter(gl.ACTIVE_TEXTURE),depth:gl.isEnabled(gl.DEPTH_TEST),blend:gl.isEnabled(gl.BLEND),mask:gl.getParameter(gl.DEPTH_WRITEMASK),srcRGB:gl.getParameter(gl.BLEND_SRC_RGB),dstRGB:gl.getParameter(gl.BLEND_DST_RGB),srcAlpha:gl.getParameter(gl.BLEND_SRC_ALPHA),dstAlpha:gl.getParameter(gl.BLEND_DST_ALPHA),cull:gl.isEnabled(gl.CULL_FACE)};
    gl.activeTexture(gl.TEXTURE0);const tex=gl.getParameter(gl.TEXTURE_BINDING_2D);
    try{
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);
      gl.useProgram(program);gl.uniform1i(loc.image,0);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.enable(gl.DEPTH_TEST);
      if(labels.length){
        updateLabels(labels,font,color,mode);const vertices=[];
        for(const a of labels.slice(0,801)){
          const uv=labelUV.get(labelId(a));if(!uv)continue;
          const p=viewPoint(V.worldView,worldPoint(a.position,V.display)),r=a.radius*V.display.scale,h=a.height*V.display.scale,w=h*3.2;
          if(p[2]>=-.03)continue;
          quad(vertices,p[0]-w/2,p[1]-h/2+(a.physical?h:0),p[2]+r*1.01,w,h,...uv);
        }
        batch(vertices,identity,V.worldProj,labelTexture,gl.TRIANGLES,[1,1,1,1]);
      }
      // Real-space analysis geometry follows the same scientific transform.
      const groups=new Map();
      for(const line of scienceLines){const key=JSON.stringify(line.color);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(...line.a,0,0,...line.b,0,0);}
      for(const [key,vertices] of groups)batch(vertices,V.view,V.proj,null,gl.LINES,JSON.parse(key));
      // Reciprocal-space panels have independent display scales; never treat k as an atom position.
      const active=new Set(reciprocal.map(r=>r.id));
      for(const [id,entry] of reciprocalTextures)if(!active.has(id)){gl.deleteTexture(entry.texture);reciprocalTextures.delete(id);}
      for(const [i,r] of reciprocal.entries()){
        let entry=reciprocalTextures.get(r.id);
        if(!entry){entry={texture:gl.createTexture(),source:null};reciprocalTextures.set(r.id,entry);}
        if(entry.source!==r.canvas){upload(entry.texture,r.canvas);entry.source=r.canvas;}
        const vertices=[],width=.43,height=width*r.canvas.height/r.canvas.width;
        quad(vertices,.22,.32-i*.46-height,-1.05,width,height);
        batch(vertices,V.worldView,V.worldProj,entry.texture,gl.TRIANGLES,[1,1,1,1]);
      }
      const lines=[];
      for(const r of V.rays){lines.push(...r.origin,0,0,...r.origin.map((x,i)=>x+r.dir[i]*r.length),0,0);}
      batch(lines,V.worldView,V.worldProj,null,gl.LINES,[.25,.95,.8,1]);
      // The small interaction panel stays in reference space; it is not scientific geometry.
      gl.disable(gl.DEPTH_TEST);updatePanel(V.display.scale/V.display.initialScale,selected);
      const vertices=[];quad(vertices,panel.left,panel.bottom,panel.z,panel.width,panel.height);
      batch(vertices,V.worldView,V.worldProj,panelTexture,gl.TRIANGLES,[1,1,1,1]);
    }finally{
      gl.bindTexture(gl.TEXTURE_2D,tex);gl.activeTexture(old.active);gl.bindVertexArray(old.vao);gl.bindBuffer(gl.ARRAY_BUFFER,old.buffer);gl.useProgram(old.program);
      gl.depthMask(old.mask);gl.blendFuncSeparate(old.srcRGB,old.dstRGB,old.srcAlpha,old.dstAlpha);
      for(const [flag,on] of [[gl.DEPTH_TEST,old.depth],[gl.BLEND,old.blend],[gl.CULL_FACE,old.cull]])on?gl.enable(flag):gl.disable(flag);
    }
  }
  function dispose(){for(const entry of reciprocalTextures.values())gl.deleteTexture(entry.texture);reciprocalTextures.clear();gl.deleteTexture(panelTexture);gl.deleteTexture(labelTexture);gl.deleteBuffer(buffer);gl.deleteVertexArray(vao);gl.deleteProgram(program);}
  return {draw,dispose};
}
