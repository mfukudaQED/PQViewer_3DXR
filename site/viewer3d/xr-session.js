// SPDX-License-Identifier: MPL-2.0
import {createXRPanel} from "./xr-panel.js";
// Only the display transform uses meters; scientific view-space remains angstroms.
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k);
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const identity=()=>[[1,0,0],[0,1,0],[0,0,1]];
const rotate=(R,v)=>R[0].map((_,i)=>R.reduce((n,c,k)=>n+c[i]*v[k],0));
const inverseRotate=(R,v)=>R.map(c=>dot(c,v));
const yaw=(v,a)=>[Math.cos(a)*v[0]+Math.sin(a)*v[2],v[1],-Math.sin(a)*v[0]+Math.cos(a)*v[2]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const n=Math.hypot(...v);return n>1e-7?mul(v,1/n):null;};
const rotationOf=m=>[0,1,2].map(i=>Array.from(m.slice(i*4,i*4+3)));
const handPose=p=>p?.transform?.matrix?{position:Array.from(p.transform.matrix.slice(12,15)),rotation:rotationOf(p.transform.matrix)}:null;
function pairPose(a,b){
  const delta=sub(b.position,a.position),distance=Math.hypot(...delta);if(distance<.025)return null;
  const x=mul(delta,1/distance),up=add(a.rotation[1],b.rotation[1]),z=unit(cross(x,up))||unit(cross(x,add(a.rotation[2],b.rotation[2])));
  if(!z)return null;
  return {position:mul(add(a.position,b.position),.5),rotation:[x,cross(z,x),z],distance};
}
export function grabTransform(base,first,current){
  const Q=v=>rotate(current.rotation,inverseRotate(first.rotation,v));
  const scale=clamp(base.scale*(current.distance&&first.distance?current.distance/first.distance:1),base.initialScale*.1,base.initialScale*10);
  return {...base,scale,rotation:base.rotation.map(Q),offset:add(current.position,mul(Q(sub(base.offset,first.position)),scale/base.scale))};
}
function movePanel(base,first,current){
  const Q=v=>rotate(current.rotation,inverseRotate(first.rotation,v));
  return {origin:add(current.position,Q(sub(base.origin,first.position))),rotation:base.rotation.map(Q)};
}
function questButtons(input){
  return input.gamepad?.mapping==="xr-standard"&&(input.profiles||[]).some(p=>["oculus-touch","oculus-touch-v2","oculus-touch-v3","meta-quest-touch-plus","meta-quest-touch-pro"].includes(p));
}
export function worldPoint(p,d){return add(d.offset,mul(rotate(d.rotation||identity(),sub(p,d.center)),d.scale));}
export function worldRay(pose){const m=pose.transform.matrix;return {origin:[m[12],m[13],m[14]],dir:[-m[8],-m[9],-m[10]]};}
export const panel={left:-.48,bottom:-.38,z:-.9,width:.38,height:.20};
export function panelHit(ray){
  const t=(panel.z-ray.origin[2])/ray.dir[2];
  if(!Number.isFinite(t)||t<=0)return null;
  const p=add(ray.origin,mul(ray.dir,t)),u=(p[0]-panel.left)/panel.width,v=(p[1]-panel.bottom)/panel.height;
  if(u<0||u>1||v<0||v>1)return null;
  return {t,action:v<.30?(u<.55?"reset":"exit"):"panel"};
}
export function updateDisplay(d,input,dt){
  if(input.translation)d.offset=add(d.offset,input.translation);
  if(Number.isFinite(input.yaw))d.rotation=(d.rotation||identity()).map(v=>yaw(v,input.yaw*dt));
  if(Number.isFinite(input.zoom))d.scale=clamp(d.scale*Math.exp(input.zoom*dt),d.initialScale*.1,d.initialScale*10);
  return d;
}
export function createDisplayTransform(bounds){
  const center=bounds.min.map((v,i)=>(v+bounds.max[i])*.5);
  const diameter=Math.max(1,Math.hypot(...bounds.max.map((v,i)=>v-bounds.min[i])));
  if(!center.every(Number.isFinite)||!Number.isFinite(diameter))throw Error("Invalid XR scene bounds");
  const scale=1/diameter,offset=[0,0,-1.5];
  return {center,scale,initialScale:scale,offset,rotation:identity()};
}
export function scientificView(xrView,display,viewport){
  const {center,scale,offset}=display,m=xrView.transform.inverse.matrix;
  const view=Array.from(m),proj=Array.from(xrView.projectionMatrix),R=display.rotation||identity();
  for(let c=0;c<3;c++)for(let i=0;i<3;i++)view[c*4+i]=m[i]*R[c][0]+m[4+i]*R[c][1]+m[8+i]*R[c][2];
  for(let i=0;i<3;i++)view[12+i]=(m[12+i]+m[i]*offset[0]+m[4+i]*offset[1]+m[8+i]*offset[2])/scale-view[i]*center[0]-view[4+i]*center[1]-view[8+i]*center[2];
  for(let i=0;i<12;i++)proj[i]*=scale;
  const t=xrView.transform.position;
  const eye=add(center,inverseRotate(R,mul(sub([t.x,t.y,t.z],offset),1/scale)));
  return {view,proj,eye,worldView:Array.from(m),worldProj:Array.from(xrView.projectionMatrix),origin:[viewport.x,viewport.y],width:viewport.width,height:viewport.height,distance:Math.hypot(...eye.map((v,i)=>v-center[i]))};
}
export function scientificRay(pose,display){
  const ray=worldRay(pose),R=display.rotation||identity();
  return {origin:add(display.center,inverseRotate(R,mul(sub(ray.origin,display.offset),1/display.scale))),dir:inverseRotate(R,ray.dir)};
}
export function createXRSessionController({getGL,bounds,drawView,prepareFrame,restore,pick,canStart,onState=()=>{},onError=console.error,panelAdapter={}}){
  let session=null,starting=false,space=null,display=null,ready=false,lastTime=null,error=null;
  const grips=new Map(),buttons=new Map(),dragSources=new Set(),suppressSelect=new Set();
  let ui=null,grab=null,head=null;
  const clearInput=()=>{grips.clear();buttons.clear();dragSources.clear();suppressSelect.clear();grab=null;ui?.cancelDrag();};
  const actions={reset:()=>resetModel(),exit:()=>stop().catch(onError),recenter:()=>ui?.recenter(head)};
  const status=()=>({active:!!session&&ready,starting,error});
  const notify=()=>onState(status());
  function resetModel(){if(display){display=createDisplayTransform(bounds());clearInput();}}
  const supported=()=>globalThis.navigator?.xr?.isSessionSupported("immersive-vr")??Promise.resolve(false);
  function reset(s){
    if(session!==s)return;
    session=null;space=null;display=null;ready=false;clearInput();ui=null;head=null;lastTime=null;
    restore();notify();
  }
  async function start(){
    if(starting||session||!canStart())throw Error("XR unavailable or busy");
    if(!globalThis.navigator?.xr||!globalThis.navigator?.userActivation?.isActive)throw Error("XR requires a supported device and explicit user activation");
    const gl=getGL();if(!gl||gl.isContextLost())throw Error("WebGL unavailable");
    starting=true;error=null;notify();let s;
    try{
      s=await navigator.xr.requestSession("immersive-vr");
      session=s;s.addEventListener("end",()=>reset(s),{once:true});
      await gl.makeXRCompatible();
      if(session!==s||!canStart())throw Error("XR start cancelled");
      s.updateRenderState({baseLayer:new XRWebGLLayer(s,gl,{alpha:false,depth:true,antialias:true}),depthNear:.03,depthFar:100});
      space=await s.requestReferenceSpace("local");
      if(session!==s)throw Error("XR session ended");
      display=createDisplayTransform(bounds());ui=createXRPanel(panelAdapter);ready=true;notify();
      s.addEventListener("squeezestart",e=>{if(session!==s)return;const p=e.frame?.getPose(e.inputSource.targetRaySpace,space),hit=p?ui.hit(worldRay(p)):null;
        if(dragSources.size||[...grips.values()].includes("panel"))return;
        if(hit&&hit.id!=="header")return;
        if(hit?.id==="header"&&grips.size)return;
        if(grips.size>=2)return;grips.set(e.inputSource,hit?.id==="header"?"panel":"model");grab=null;});
      s.addEventListener("squeezeend",e=>{grips.delete(e.inputSource);grab=null;});
      s.addEventListener("inputsourceschange",e=>{for(const source of e.removed||[]){grips.delete(source);buttons.delete(source);if(dragSources.delete(source))ui.cancelDrag();suppressSelect.delete(source);}grab=null;});
      s.addEventListener("selectstart",e=>{if(session!==s||grips.size||dragSources.size)return;suppressSelect.delete(e.inputSource);const p=e.frame.getPose(e.inputSource.targetRaySpace,space);if(p&&ui.beginDrag(ui.hit(worldRay(p))))dragSources.add(e.inputSource);});
      s.addEventListener("selectend",e=>{if(session!==s)return;if(dragSources.delete(e.inputSource))ui.cancelDrag();suppressSelect.delete(e.inputSource);});
      s.addEventListener("select",e=>{
        if(session!==s||!space||!display||grips.size)return;
        if(dragSources.has(e.inputSource)){ui.endDrag(actions);dragSources.delete(e.inputSource);return;}
        if(suppressSelect.delete(e.inputSource))return;
        const pose=e.frame.getPose(e.inputSource.targetRaySpace,space);
        if(pose)try{
          const hit=ui.hit(worldRay(pose));
          if(hit){ui.activate(hit,actions);return;}
          if(canStart())pick(scientificRay(pose,display));
        }catch(e){onError(e);}
      });
      const frame=(time,f)=>{
        if(session!==s)return;
        try{
          if(gl.isContextLost())throw Error("XR WebGL context lost");
          const pose=f.getViewerPose(space),layer=s.renderState.baseLayer;
          const dt=lastTime===null?0:clamp((time-lastTime)*.001,0,.05);lastTime=time;
          if(pose&&layer){
            head=pose;const inputs=Array.from(s.inputSources||[]),rays=[],hands=[];
            // Sample all controllers before changing the model or panel.
            for(const input of inputs){
              const p=f.getPose(input.targetRaySpace,space);
              if(grips.has(input)){const g=input.gripSpace?f.getPose(input.gripSpace,space):p;if(g)hands.push({input,kind:grips.get(input),pose:handPose(g)});}
              if(dragSources.has(input)){if(p)ui.dragAt(ui.hit(worldRay(p)));else{ui.cancelDrag();dragSources.delete(input);suppressSelect.add(input);}}
              if(questButtons(input)){
                const prev=buttons.get(input)||{a:false,b:false,start:0,long:false},a=!!input.gamepad.buttons?.[4]?.pressed,b=!!input.gamepad.buttons?.[5]?.pressed;
                if(input.handedness==="left"){
                  if(a&&!prev.a){prev.start=time;prev.long=false;}
                  if(a&&!prev.long&&time-prev.start>=650){ui.shortcut("recenter",actions);prev.long=true;}
                  if(!a&&prev.a&&!prev.long)ui.shortcut("panel",actions);
                  if(b&&!prev.b)ui.shortcut("help",actions);
                }else if(input.handedness==="right"){
                  if(a&&!prev.a)ui.shortcut("md",actions);
                  if(b&&!prev.b)ui.shortcut("back",actions);
                }
                Object.assign(prev,{a,b});buttons.set(input,prev);
              }
            }
            const valid=hands.length===grips.size&&hands.every(h=>h.pose);
            if(valid&&hands.length){
              const chosen=hands.slice(0,2),kind=chosen[0].kind,current=chosen.length===2?pairPose(chosen[0].pose,chosen[1].pose):chosen[0].pose;
              if(!current)grab=null;
              else if(!grab||grab.kind!==kind||grab.sources.length!==chosen.length||grab.sources.some((x,i)=>x!==chosen[i].input)){
                grab={kind,sources:chosen.map(h=>h.input),first:current,base:structuredClone(kind==="panel"?ui.pose():display)};
              }else if(kind==="panel"){const q=movePanel(grab.base,grab.first,current);ui.setPose(q.origin,q.rotation);}
              else display=grabTransform(grab.base,grab.first,current);
            }else grab=null;
            if(!grips.size&&!dragSources.size){let x=0,y=0;for(const input of inputs){const axes=input.gamepad?.mapping==="xr-standard"?input.gamepad.axes:null;if(axes?.length>=4){if(Math.abs(axes[2])>Math.abs(x))x=axes[2];if(Math.abs(axes[3])>Math.abs(y))y=axes[3];}}updateDisplay(display,{yaw:Math.abs(x)>.18?x*1.5:0,zoom:Math.abs(y)>.18?-y*1.2:0},dt);}
            let hover=null;
            for(const input of inputs){const p=f.getPose(input.targetRaySpace,space);if(p){const ray=worldRay(p),hit=ui.hit(ray);if(hit&&!hover)hover=hit;rays.push({...ray,length:Math.min(hit?.t??2,2)});}}
            ui.moveHover(hover);
            prepareFrame(time);
            ui.update(display,undefined,time);
            const draw=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING),read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),vp=gl.getParameter(gl.VIEWPORT),sc=gl.getParameter(gl.SCISSOR_BOX),enabled=gl.isEnabled(gl.SCISSOR_TEST);
            try{
              gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.enable(gl.SCISSOR_TEST);
              for(const eye of pose.views){
                const v=layer.getViewport(eye);if(!v)continue;
                gl.viewport(v.x,v.y,v.width,v.height);gl.scissor(v.x,v.y,v.width,v.height);
                gl.colorMask(true,true,true,true);gl.depthMask(true);
                drawView({...scientificView(eye,display,v),display,rays,ui});
              }
            }finally{
              gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,draw);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read);gl.viewport(...vp);gl.scissor(...sc);if(!enabled)gl.disable(gl.SCISSOR_TEST);
            }
          }else{grab=null;ui.cancelDrag();for(const source of dragSources)suppressSelect.add(source);dragSources.clear();}
          if(session===s)s.requestAnimationFrame(frame);
        }catch(e){error=e.message;onError(e);s.end().catch(()=>reset(s));}
      };
      s.requestAnimationFrame(frame);
    }catch(e){error=e.message;if(s){try{await s.end();}catch{}reset(s);}throw e;}
    finally{starting=false;notify();}
  }
  async function stop(){const s=session;if(s)await s.end();}
  return Object.freeze({supported,start,stop,status,resetModel,sessionToken:()=>session,displayStatus:()=>display?structuredClone(display):null});
}
