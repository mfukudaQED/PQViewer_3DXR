// SPDX-License-Identifier: MPL-2.0
// Main-window controls keep the browser's trusted activation for requestSession.
export function mountXRControls(root,controller){
  const group=root.ownerDocument.createElement("div");
  group.className="grp grpCollapsed";group.id="pqcaWebXRPanel";
  group.innerHTML='<h4><button class="grpToggle" type="button" aria-label="Expand WebXR panel" aria-expanded="false">+</button>WebXR</h4><div class="grid"><div class="subgrp" style="flex-basis:100%"><span id="pqcaWebXRStatus" class="small" role="status">Checking WebXR…</span><button id="pqcaWebXRButton" type="button" disabled>Enter VR</button></div></div>';
  root.append(group);
  const button=group.querySelector("#pqcaWebXRButton"),status=group.querySelector("#pqcaWebXRStatus"),heading=group.querySelector(":scope > h4"),toggle=heading.querySelector(".grpToggle");
  let available=null,disposed=false,working=false,problem=null;
  heading.addEventListener("click",e=>{
    if(e.target.closest?.(".helpBtn"))return;
    const collapsed=group.classList.toggle("grpCollapsed");
    toggle.textContent=collapsed?"+":"−";
    toggle.setAttribute("aria-expanded",String(!collapsed));
    toggle.setAttribute("aria-label",(collapsed?"Expand":"Collapse")+" WebXR panel");
  });
  function update(s=controller.status()){
    if(disposed)return;
    button.textContent=s.active?"Exit VR":"Enter VR";
    button.disabled=working||s.starting||(!s.active&&available!==true);
    status.textContent=s.active?"In VR":s.starting||working?"Starting…":s.error||problem?"Error: "+(s.error||problem):available===null?"Checking WebXR…":available?"Ready":"Unsupported: immersive VR is unavailable on this device/browser.";
  }
  const check=async()=>{try{available=await controller.supported();problem=null;}catch(e){available=false;problem=e.message;}update();};
  button.addEventListener("click",async()=>{
    if(working)return;
    working=true;problem=null;
    try{
      // No async capability probe precedes the session request.
      const task=controller.status().active?controller.stop():controller.start();
      update();await task;
    }catch(e){problem=e.message;}
    finally{working=false;update();}
  });
  const xr=globalThis.navigator?.xr;
  xr?.addEventListener?.("devicechange",check);
  check();
  return {update,dispose(){disposed=true;xr?.removeEventListener?.("devicechange",check);group.remove();}};
}
