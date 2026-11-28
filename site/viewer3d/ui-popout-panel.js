// Original panel transport binding for the isolated U1 candidate.
// Only reviewed operations enter the registry; the unreviewed UI is not released.
import {createPopoutHost,createPopoutClient,newPopoutToken} from "./ui-popout-channel.js";
const displayRules=Object.freeze({
  showAtoms:"boolean",showBonds:"boolean",showCell:"boolean",showAtomLabels:"boolean",
  showStructure:"boolean",depthCueing:"boolean",showAxes:"boolean",showSubcellLines:"boolean",
  atomOutline:"boolean",showViewGizmo:"boolean",showLatticeGizmo:"boolean",showPlaneNormalInfo:"boolean",
  projectionMode:["perspective","orthographic"],labelMode:["index","symbol","both"],
  atomPreset:["custom","vesta","jmol","cpk"],bondStyle:["tube","hqTube","line"]
});
const visualFields=Object.freeze({visible:"atomVisualVisible",color:"atomVisualColor",radius:"atomVisualRadius",opacity:"atomVisualOpacity"});
const builderFields=["builderSymbol","builderElementSelect","dupDx","dupDy","dupDz"];
const builderButtons=Object.freeze({addAtomBtn:"add",changeElementBtn:"replace",deleteAtomsBtn:"delete",duplicateAtomsBtn:"duplicate",moveSelectedVectorBtn:"move"});
const toolbarButtons=Object.freeze({atomVisualShowAll:"show",atomVisualHideSelected:"hide",atomVisualReset:"reset"});
const validVisual=(kind,v)=>kind==="visible"?typeof v==="boolean":kind==="color"?typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v):kind==="radius"?Number.isFinite(v)&&v>0&&v<=100:kind==="opacity"&&Number.isFinite(v)&&v>=0&&v<=1;
const coordFields=Object.freeze({xyz:["editX","editY","editZ"],fractional:["editF1","editF2","editF3"]});
const coordButtons=Object.freeze({applyXYZCoordBtn:"xyz",applyFracCoordBtn:"fractional"});
const coordBound=v=>Array.isArray(v)&&v.length===3&&[0,1,2].every(i=>Object.hasOwn(v,i)&&Number.isFinite(v[i])&&Math.abs(v[i])<=1e5);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const exact=(a,keys)=>a&&typeof a==="object"&&!Array.isArray(a)&&Object.keys(a).length===keys.length&&keys.every(k=>own(a,k));
function validValue(id,value){const rule=displayRules[id];return rule==="boolean"?typeof value==="boolean":Array.isArray(rule)&&rule.includes(value);}
export function createPanelOwner({getState,snapshot,snapshotJSON=null,getControl,readControls,writeControls,rebuild,render,clearSelection,updateSelection,updateHighlight,blocked,coordinate=null,atomEditing=null,quickDisplay=null,canvasSelection=null,structureLoad=null,atomGesture=null,cameraView=null,pivot=null,sourceAccess=null}){
  let last=null,heads=null,revision=0,epoch=0,fatal=false,active=false,reading=false;
  const atomKeys=new WeakMap(),historyRecords=new WeakMap();
  let registry=null,gesture=null,terminal=null,sourceEpoch=0,cropCheckpoint=null;
  const sourceIds=new WeakMap();let nextSourceId=0;
  const sourceId=o=>{if(!o||typeof o!=="object")return null;if(!sourceIds.has(o))sourceIds.set(o,++nextSourceId);return sourceIds.get(o);};
  function sourceStamp(){const s=getState(),rows=a=>(a||[]).map(v=>[sourceId(v),sourceId(v.values),v.nx,v.ny,v.nz,v.components,v.name]);return JSON.stringify([sourceEpoch,rows(s.volumes),rows(s.fields),s.activeVolume,s.activeField,s.colorVolumeIndex]);}
  function atomKey(atom){if(!atomKeys.has(atom))atomKeys.set(atom,newPopoutToken());return atomKeys.get(atom);}
  function atomRows(){return getState().atoms.map(atomKey);}
  function bindKeys(atoms,keys){if(atoms.length!==keys.length)throw Error("Invalid atom identity checkpoint");atoms.forEach((a,i)=>atomKeys.set(a,keys[i]));}
  // Only in-memory checkpoints issued by this owner may preserve identity.
  function captureHistory(st){
    const s=getState();
    historyRecords.set(st,{keys:atomRows(),structureId,pivotSelected:s.pivotSelected,activePivotKey:s.activePivotKey});
    return st;
  }
  function restoreHistoryAtoms(st){
    const record=historyRecords.get(st);if(!record)return null;
    const atoms=structuredClone(st.atoms);bindKeys(atoms,record.keys);return atoms;
  }
  function restoreHistoryExtras(st){
    const record=historyRecords.get(st);if(record){const s=getState();s.pivotSelected=record.pivotSelected;s.activePivotKey=record.activePivotKey;structureId=record.structureId;}
  }
  let structureId="legacy-panel-"+newPopoutToken();
  function readRevision(){
    const s=getState(),stateJSON=snapshotJSON?snapshotJSON():JSON.stringify(snapshot());
    // Use the same complete serialized state without constructing an idle rollback copy.
    // The trusted Main supplies the exact serializer also used by snapshot().
    const extras=JSON.stringify({atomKeys:atomEditing?atomRows():null,pivotSelected:s.pivotSelected,activePivotKey:s.activePivotKey,
      undo:s.undoStack.length,redo:s.redoStack.length,source:sourceAccess?sourceStamp():null,blocked:reading||!!gesture||!!cropCheckpoint||!!blocked()});
    const current='{"state":'+stateJSON+','+extras.slice(1);
    const h=[s.undoStack.at(-1),s.redoStack.at(-1)];
    if(last!==null&&(current!==last||!heads||h.some((v,i)=>v!==heads[i]))){revision++;epoch++;}
    last=current;heads=h;
    return {structureId,revision,stateEpoch:epoch};
  }
  function transaction(fn){
    if(fatal||active||blocked())throw Error("Owner unavailable");
    const s=getState(),before={config:structuredClone(s.config),selected:structuredClone(s.selectedAtoms),
      primary:structuredClone(s.primarySelection),undo:s.undoStack.slice(),redo:s.redoStack.slice()};
    active=true;
    try{fn();if(s.undoStack.length!==before.undo.length||s.redoStack.length!==before.redo.length||
      s.undoStack.some((v,i)=>v!==before.undo[i])||s.redoStack.some((v,i)=>v!==before.redo[i]))throw Error("Unexpected history mutation");}
    catch(e){
      try{
        for(const k of Object.keys(s.config))if(!own(before.config,k))delete s.config[k];
        Object.assign(s.config,before.config);s.selectedAtoms=before.selected;s.primarySelection=before.primary;
        s.undoStack=before.undo;s.redoStack=before.redo;
        writeControls();updateHighlight();updateSelection();rebuild();render();
      }catch(_){fatal=true;}
      throw e;
    }finally{active=false;}
  }
  // Coordinate edits use the original history owner, not a second undo stack.
  function coordinateTransaction(mode,values){
    if(!coordinate||fatal||active||blocked())throw Error("Coordinate owner unavailable");
    const s=getState(),bi=coordinate.activeIndex(),target=mode==="xyz"?values:coordinate.toCartesian(values);
    if(!Number.isInteger(bi)||!s.atoms[bi]||!coordBound(target))throw Error("Invalid coordinate or selection");
    const before=snapshot(),positions=s.atoms.map(a=>a.position.slice()),undo=s.undoStack.slice(),redo=s.redoStack.slice();
    const selection=structuredClone(s.selectedAtoms),primary=structuredClone(s.primarySelection);
    active=true;
    try{
      coordFields[mode].forEach((id,i)=>{getControl(id).value=String(values[i]);});
      coordinate.apply(mode);
      const expectedUndo=undo.slice(Math.max(0,undo.length-99));
      if(s.atoms.length!==positions.length||s.atoms.some((a,i)=>a.position.some((v,j)=>v!==(i===bi?target[j]:positions[i][j])))||
        s.undoStack.length!==expectedUndo.length+1||expectedUndo.some((v,i)=>s.undoStack[i]!==v)||
        JSON.stringify(s.undoStack.at(-1))!==JSON.stringify(before)||s.redoStack.length)throw Error("Unexpected coordinate commit");
    }catch(e){
      try{
        if(s.atoms.length!==positions.length)throw Error("Unexpected atom count");
        s.atoms.forEach((a,i)=>{a.position=positions[i];});s.selectedAtoms=selection;s.primarySelection=primary;
        s.undoStack=undo;s.redoStack=redo;rebuild();updateHighlight();updateSelection();coordinate.load();render();
      }catch(_){fatal=true;}
      throw e;
    }finally{active=false;}
  }
  function atomTransaction(history,apply,verify=()=>true,allowCrop=false,selectionOnly=false){
    if(!atomEditing||fatal||active||reading||gesture||(!allowCrop&&cropCheckpoint)||(selectionOnly?selectionBlocked():blocked()))throw Error("Atom owner unavailable");
    const s=getState(),before=snapshot(),undo=s.undoStack.slice(),redo=s.redoStack.slice(),anchor=atomEditing.getAnchor();
    const fields=["atoms","cell","origin","manualBonds","deletedBonds","atomGroups","nextGroupId","config","camera","manualPivot","selectedAtoms","primarySelection","pivotSelected","activePivotKey"];
    const keys=atomRows(),priorStructureId=structureId,raw=Object.fromEntries(fields.map(k=>[k,structuredClone(s[k])]));
    active=true;
    try{
      apply();
      const sameStack=(actual,expected)=>actual.length===expected.length&&expected.every((v,i)=>actual[i]===v);
      let valid;
      if(history==="undo"||history==="redo"){
        const from=history==="undo"?undo:redo,to=history==="undo"?redo:undo;
        const actualFrom=history==="undo"?s.undoStack:s.redoStack,actualTo=history==="undo"?s.redoStack:s.undoStack;
        valid=sameStack(actualFrom,from.slice(0,-1))&&sameStack(actualTo.slice(0,-1),to)&&actualTo.length===to.length+1&&
          JSON.stringify(actualTo.at(-1))===JSON.stringify(before);
      }else if(history==="optional"&&sameStack(s.undoStack,undo)&&sameStack(s.redoStack,redo)){
        valid=JSON.stringify(snapshot())===JSON.stringify(before);
      }else{
        const expected=history?undo.slice(Math.max(0,undo.length-99)):undo;
        valid=s.undoStack.length===expected.length+(history?1:0)&&expected.every((v,i)=>s.undoStack[i]===v)&&
          (history?(s.redoStack.length===0&&JSON.stringify(s.undoStack.at(-1))===JSON.stringify(before)):sameStack(s.redoStack,redo));
      }
      if(!valid||!verify())throw Error("Unexpected atom commit");
    }catch(e){
      try{Object.assign(s,raw);structureId=priorStructureId;bindKeys(s.atoms,keys);s.undoStack=undo;s.redoStack=redo;atomEditing.setAnchor(anchor);
        writeControls();rebuild();updateHighlight();updateSelection();atomEditing.refresh();sourceAccess?.historyChanged();render();
      }catch(_){fatal=true;}
      throw e;
    }finally{active=false;}
  }
  // Only the reviewed selection operations may use the source-loaded boundary.
  const hasSource=()=>!!(getState().volumes?.length||getState().fields?.length);
  function selectionBlocked(){
    if(!hasSource())return isBlocked();
    return !sourceCanWrite();
  }
  function selectionTransaction(apply,verify=()=>true){
    const s=getState(),before=snapshot(),keys=atomRows(),stamp=sourceStamp(),oldId=structureId;
    const refs=["volumes","fields","isoMeshes","isoMeshCache"].map(k=>[k,s[k],Array.isArray(s[k])?s[k].slice():null]);
    const buffers=[...(s.volumes||[]),...(s.fields||[])].map(o=>[o,o.values,o.values?.byteLength]);
    const sourcesSame=()=>sourceStamp()===stamp&&refs.every(([k,v,entries])=>s[k]===v&&(!entries||stackSame(s[k],entries)))&&buffers.every(([o,v,n])=>o.values===v&&v?.byteLength===n);
    try{
      atomTransaction(false,apply,()=>{
        const after=snapshot();
        return sourcesSame()&&structureId===oldId&&stackSame(atomRows(),keys)&&Object.keys(before).filter(k=>!["selectedAtoms","primarySelection"].includes(k)).every(k=>JSON.stringify(before[k])===JSON.stringify(after[k]))&&verify();
      },false,true);
    }catch(e){
      // Trusted selection code never writes source buffers. Do not copy giant grids
      // or silently recover a source invariant violation by weakening the owner.
      if(!sourcesSame())fatal=true;
      throw e;
    }
  }
  function rowIndex(key){return typeof key==="string"?atomRows().indexOf(key):-1;}
  function operations(kind,srcPanel,core=false){
    const map=new Map();
    for(const id of Object.keys(displayRules)){
      if(!getControl(id)||!srcPanel.contains(getControl(id)))continue;
      map.set("display."+id,{validate:a=>exact(a,["value"])&&validValue(id,a.value)&&
        !!getControl(id)&&srcPanel.contains(getControl(id))&&!getControl(id).disabled,
        apply:a=>transaction(()=>{
          const el=getControl(id);
          if(displayRules[id]==="boolean")el.checked=a.value;else el.value=a.value;
          // Same semantic path as the original bindControls change handler, once.
          readControls(true,id);render();
          if(getState().config[id]!==a.value)throw Error("Display operation not applied");
        })});
    }
    if(kind==="selection")map.set("selection.clear",{validate:a=>exact(a,[])&&
      !!getControl("clearSelectionBtn")&&srcPanel.contains(getControl("clearSelectionBtn"))&&!getControl("clearSelectionBtn").disabled,
      apply:()=>hasSource()?selectionTransaction(()=>{clearSelection();render();},()=>!getState().selectedAtoms.length&&!getState().primarySelection):transaction(()=>{clearSelection();render();if(getState().selectedAtoms.length)throw Error("Selection not cleared");})});
    if(kind==="selection"&&coordinate){
      for(const [button,mode] of Object.entries(coordButtons))map.set("coordinate."+mode,{validate:a=>exact(a,["values"])&&coordBound(a.values)&&srcPanel.contains(getControl(button))&&!getControl(button).disabled&&coordFields[mode].every(id=>srcPanel.contains(getControl(id)))&&Number.isInteger(coordinate.activeIndex()),apply:a=>coordinateTransaction(mode,a.values)});
      map.set("coordinate.load",{validate:a=>exact(a,[])&&srcPanel.contains(getControl("loadActiveCoordBtn")),apply:()=>{coordinate.load();}});
    }
    if(kind==="selection"&&atomEditing){
      const nodeFor=(key,field)=>{const i=rowIndex(key),list=getControl("atomVisualList");
        return i>=0&&list&&srcPanel.contains(list)?list.querySelector('tr[data-index="'+i+'"] .'+visualFields[field]):null;};
      map.set("atom.pick",{validate:a=>exact(a,["key","range"])&&typeof a.range==="boolean"&&rowIndex(a.key)>=0&&!!getControl("atomVisualList")&&srcPanel.contains(getControl("atomVisualList")),
        apply:a=>hasSource()?selectionTransaction(()=>atomEditing.pick(rowIndex(a.key),a.range)):atomTransaction(false,()=>atomEditing.pick(rowIndex(a.key),a.range))});
      map.set("atom.visual",{validate:a=>exact(a,["key","field","value"])&&own(visualFields,a.field)&&validVisual(a.field,a.value)&&!!nodeFor(a.key,a.field),
        apply:a=>{
          const i=rowIndex(a.key),s=getState(),ids=atomEditing.selected();
          const targets=ids.includes(i)&&["color","opacity"].includes(a.field)?ids:[i];
          const property={visible:"visible",color:"customColor",radius:"customRadius",opacity:"opacity"}[a.field];
          atomTransaction(true,()=>{const el=nodeFor(a.key,a.field);if(!el)throw Error("Missing original atom control");if(a.field==="visible")el.checked=a.value;else el.value=String(a.value);atomEditing.visual(el);},
            ()=>targets.every(j=>s.atoms[j][property]===a.value));
        }});
      for(const [id,action] of Object.entries(toolbarButtons))map.set("atom."+action,{validate:a=>exact(a,[])&&!!getControl(id)&&srcPanel.contains(getControl(id))&&(action!=="hide"||atomEditing.selected().length>0),
        apply:()=>{
          const s=getState(),keys=atomRows(),selected=new Set(atomEditing.selected()),expected=structuredClone(s.atoms);
          expected.forEach((a,i)=>{
            if(action==="hide"&&selected.has(i))a.visible=false;
            if(action==="show"||action==="reset")a.visible=true;
            if(action==="reset"){a.opacity=1;delete a.customColor;delete a.customRadius;}
          });
          atomTransaction(true,()=>atomEditing.toolbar(action),()=>JSON.stringify(s.atoms)===JSON.stringify(expected)&&
            JSON.stringify(atomRows())===JSON.stringify(keys)&&(action!=="hide"||(!s.selectedAtoms.length&&!s.primarySelection)));
        }});
    }
    if(kind==="control"&&atomEditing){
      const capacity=n=>{const c=getState().config;return Number.isSafeInteger(n)&&n>=0&&n*c.repX*c.repY*c.repZ<=2000;};
      const validBuilder=(action,a)=>{
        const s=getState(),ids=atomEditing.selected();
        if(action==="add"||action==="replace"){
          if(!exact(a,["symbol"])||!atomEditing.known(a.symbol))return false;
          return action==="add"?capacity(s.atoms.length+1)&&coordBound(atomEditing.pivot()):ids.length>0;
        }
        if(action==="delete")return exact(a,[])&&ids.length>0;
        if(!exact(a,["delta"])||!coordBound(a.delta)||!ids.length)return false;
        return (action!=="duplicate"||capacity(s.atoms.length+ids.length))&&ids.every(i=>coordBound(s.atoms[i].position.map((x,j)=>x+a.delta[j])));
      };
      for(const [id,action] of Object.entries(builderButtons))map.set("builder."+action,{validate:a=>((core&&["add","move"].includes(action))||
          (!!getControl(id)&&srcPanel.contains(getControl(id))&&!getControl(id).disabled))&&validBuilder(action,a),
        apply:a=>{
          const s=getState(),count=s.atoms.length,ids=atomEditing.selected(),positions=ids.map(i=>s.atoms[i].position.slice());
          const expected=action==="add"?count+1:action==="delete"?count-ids.length:action==="duplicate"?count+ids.length:count;
          atomTransaction(true,()=>{
            if(a.symbol)for(const id of ["builderSymbol","builderElementSelect"]){const el=getControl(id);if(el)el.value=a.symbol;}
            if(a.delta)["dupDx","dupDy","dupDz"].forEach((id,i)=>{const el=getControl(id);if(el)el.value=String(a.delta[i]);});
            atomEditing.builder(action,a);
          },()=>s.atoms.length===expected&&(action!=="replace"||ids.every(i=>s.atoms[i].symbol===a.symbol))&&
              (action!=="add"||s.atoms.at(-1).symbol===a.symbol)&&
              (!["move","duplicate"].includes(action)||positions.every((p,j)=>p.every((x,k)=>s.atoms[action==="move"?ids[j]:count+j].position[k]===x+a.delta[k]))));
        }});
    }
    return map;
  }
  const cropActive=()=>!!cropCheckpoint;
  const cameraBlocked=()=>fatal||active||reading||!!gesture||!!blocked();
  const isBlocked=()=>cameraBlocked()||cropActive();
  const ownerBoundary=Object.freeze({readRevision,isBlocked});
  const selectionBoundary=Object.freeze({readRevision,isBlocked:selectionBlocked});
  function historyOperation(action){
    const stack=()=>getState()[action==="undo"?"undoStack":"redoStack"];
    return {validate:a=>exact(a,[])&&!!atomEditing?.history&&historyRecords.has(stack().at(-1)),
      apply:()=>{
        const target=stack().at(-1),record=historyRecords.get(target);
        if(!record)throw Error("Untracked history checkpoint");
        atomTransaction(action,()=>atomEditing.history(action),()=>{
          const s=getState();
          return structureId===record.structureId&&atomRows().every((key,i)=>key===record.keys[i])&&s.atoms.length===record.keys.length&&
            ["atoms","cell","origin","manualBonds","deletedBonds","atomGroups","nextGroupId"].every(k=>JSON.stringify(s[k])===JSON.stringify(target[k]));
        });
      }};
  }
  // Grab and its atom-rotation submode share the original pre-preview checkpoint.
  const stackSame=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
  const gestureAllowed=(phase="terminal",mode=null)=>!!atomGesture&&!fatal&&!active&&!reading&&!atomGesture.otherBlocked(phase,mode);
  function canStartGesture(mode){
    if(!gestureAllowed("start",mode))return false;
    if(gesture)return mode==="rotate"&&getState().grab?.beforeState===gesture.before&&gestureValid();
    return !blocked()&&!cropCheckpoint;
  }
  function beginGesture(mode){
    const s=getState(),g=s[mode],before=g?.beforeState,record=historyRecords.get(before);
    if(!g||!record||record.structureId!==structureId)throw Error("Untracked atom gesture");
    if(gesture){if(mode!=="rotate"||gesture.before!==before)throw Error("Unexpected gesture transition");}
    else gesture={before,keys:atomRows(),undo:s.undoStack.slice(),redo:s.redoStack.slice(),bases:(g.bases??[]).slice(),anchor:atomEditing.getAnchor()};
    epoch++;
    if(!gestureValid())throw Error("Invalid atom gesture checkpoint");
  }
  function gestureValid(){
    if(!gesture)return false;
    const s=getState(),g=s.grab||s.rotate||s.pivotGrab,b=gesture.before;
    if(!g||g.beforeState!==b||!stackSame(g.bases??[],gesture.bases)||!stackSame(atomRows(),gesture.keys)||!stackSame(s.undoStack,gesture.undo)||!stackSame(s.redoStack,gesture.redo))return false;
    const bases=new Set(gesture.bases);
    return coordBound(s.manualPivot)&&s.atoms.every((a,i)=>coordBound(a.position)&&JSON.stringify({...a,position:b.atoms[i].position})===JSON.stringify(b.atoms[i])&&(bases.has(i)||JSON.stringify(a.position)===JSON.stringify(b.atoms[i].position)))&&
      ["cell","origin","manualBonds","deletedBonds","atomGroups","nextGroupId","selectedAtoms","primarySelection"].every(k=>JSON.stringify(s[k])===JSON.stringify(b[k]));
  }
  function rollbackGesture(g){
    const s=getState();
    try{
      atomGesture.restore(g.before);
      s.undoStack=g.undo;s.redoStack=g.redo;atomEditing.setAnchor(g.anchor);
      atomEditing.refresh();
      if(!stackSame(atomRows(),g.keys)||!stackSame(s.undoStack,g.undo)||!stackSame(s.redoStack,g.redo)||JSON.stringify(s.atoms)!==JSON.stringify(g.before.atoms))throw Error("Gesture rollback mismatch");
    }catch(e){fatal=true;throw e;}
    finally{gesture=null;epoch++;}
  }
  function previewGesture(mode,values,apply){
    if(!gestureAllowed("preview",mode)||!gesture||!getState()[mode]||!gestureValid())throw Error("Invalid atom gesture preview");
    if(!Array.isArray(values)||values.length!==(mode==="rotate"?1:3)||Array.from({length:values.length},(_,i)=>i).some(i=>!own(values,i)||!Number.isFinite(values[i])||Math.abs(values[i])>1e5))throw Error("Invalid atom gesture input");
    try{apply();if(!gestureValid())throw Error("Unexpected atom preview");}
    catch(e){rollbackGesture(gesture);throw e;}
  }
  function finishGesture(mode,confirm){
    if(!gestureAllowed("terminal",mode)||!gesture||!getState()[mode]||terminal)throw Error("Atom gesture unavailable");
    if(!gestureValid()){rollbackGesture(gesture);throw Error("Invalid atom gesture checkpoint");}
    const g=gesture;
    if(!confirm){
      try{atomGesture.cancel(mode,g.before);const s=getState();
        if(!stackSame(atomRows(),g.keys)||!stackSame(s.undoStack,g.undo)||!stackSame(s.redoStack,g.redo)||JSON.stringify(s.atoms)!==JSON.stringify(g.before.atoms)||s.grab||s.rotate||s.pivotGrab||(mode==="pivotGrab"&&JSON.stringify(s.manualPivot)!==JSON.stringify(g.before.manualPivot)))throw Error("Unexpected gesture cancel");
        gesture=null;epoch++;return;
      }catch(e){rollbackGesture(g);throw e;}
    }
    terminal=mode;
    try{return registry.executeOwned(mode==="pivotGrab"?"pivot.commit":"builder.grabCommit",{},readRevision());}
    catch(e){if(gesture)rollbackGesture(g);throw e;}
    finally{terminal=null;}
  }
  function commitGesture(){
    const g=gesture,s=getState(),expected=g.undo.slice(Math.max(0,g.undo.length-99)),atoms=structuredClone(s.atoms);
    active=true;
    try{
      atomGesture.finish(terminal);
      if(s.grab||s.rotate||s.pivotGrab||!stackSame(atomRows(),g.keys)||!stackSame(s.undoStack,[...expected,g.before])||s.redoStack.length||JSON.stringify(s.atoms)!==JSON.stringify(atoms))throw Error("Unexpected gesture commit");
      gesture=null;epoch++;
    }finally{active=false;}
  }
  // Local camera preview is separate from structural commits and their busy gate.
  // Only fixed legacy camera callbacks are accepted; no external command bypass.
  function previewCamera(kind,values){
    if(!cameraView?.preview||fatal||active||reading||!cameraView.previewAllowed(kind))throw Error("Camera preview unavailable");
    const counts={drag:2,zoom:2,wheel:2,gizmoWheel:2,viewAngle:1,viewCancel:0,spin:1};
    if(!own(counts,kind)||!Array.isArray(values)||values.length!==counts[kind]||Array.from({length:values.length},(_,i)=>i).some(i=>!own(values,i)||!Number.isFinite(values[i])||Math.abs(values[i])>1e5))throw Error("Invalid camera preview");
    if((kind==="wheel"||kind==="gizmoWheel")&&values[1]!==0&&values[1]!==1)throw Error("Invalid wheel modifier");
    const s=getState(),before=structuredClone(s.camera),scale=s.config.orthoScale,quality=s.config._cameraInteractionActive,undo=s.undoStack.slice(),redo=s.redoStack.slice(),view=s.viewRotate;
    active=true;
    try{
      const result=cameraView.preview(kind,values);
      if(!coordBound(s.camera.target)||!Number.isFinite(s.camera.distance)||s.camera.distance<=0||!Array.isArray(s.camera.quat)||s.camera.quat.length!==4||!s.camera.quat.every(Number.isFinite)||!Number.isFinite(s.config.orthoScale)||s.config.orthoScale<=0||!stackSame(s.undoStack,undo)||!stackSame(s.redoStack,redo))throw Error("Unexpected camera preview");
      if(JSON.stringify(s.camera)!==JSON.stringify(before)||s.config.orthoScale!==scale||s.viewRotate!==view)epoch++;
      return result;
    }catch(e){
      try{s.camera=before;s.config.orthoScale=scale;s.config._cameraInteractionActive=quality;s.undoStack=undo;s.redoStack=redo;s.viewRotate=view;cameraView.restorePreview();epoch++;}
      catch(_){fatal=true;}
      throw e;
    }finally{active=false;}
  }
  function canStartCamera(){return !fatal&&!active&&!reading;}
  function commandSchema(id){
    const str={type:"string",maxLength:128},num={type:"number",minimum:-1e5,maximum:1e5},bool={type:"boolean"};
    const vec={type:"array",minItems:3,maxItems:3,items:num};
    let props={};
    if(id.startsWith("display.")){const rule=displayRules[id.slice(8)];props={value:rule==="boolean"?bool:{type:"string",enum:rule}};}
    else if(id.startsWith("quick."))props={value:id==="quick.cell"?bool:{type:"string",enum:id==="quick.projection"?["orthographic","perspective"]:["none","symbol","number","both"]}};
    else if(id==="selection.canvasPick"||id==="selection.canvasRect")props={points:{type:"array",minItems:id==="selection.canvasPick"?2:4,maxItems:id==="selection.canvasPick"?2:4,items:num},mode:{type:"string",enum:["replace","add","toggle"]}};
    else if(id==="camera.align")props={direction:vec,up:vec};
    else if(id==="structure.load")props={files:{type:"array",minItems:1,maxItems:4,items:{type:"object",properties:{name:{type:"string",maxLength:256},text:{type:"string",maxLength:262144},format:{type:"string",enum:["xyz","cif"]}},required:["name","text","format"],additionalProperties:false}}};
    else if(id==="atom.pick")props={key:str,range:bool};
    else if(id==="atom.visual")props={key:str,field:{type:"string",enum:Object.keys(visualFields)},value:{}};
    else if(["builder.add","builder.replace"].includes(id))props={symbol:{type:"string",maxLength:2}};
    else if(["builder.move","builder.duplicate"].includes(id))props={delta:vec};
    else if(["coordinate.xyz","coordinate.fractional"].includes(id))props={values:vec};
    return {type:"object",properties:props,required:Object.keys(props),additionalProperties:false};
  }
  function connectCommands(commands,panels){
    if(registry)throw Error("Owner registry already connected");
    const ops=new Map();
    for(const [kind,panel] of Object.entries(panels))for(const [id,op] of operations(kind,panel,true))if(!ops.has(id))ops.set(id,op);
    if(atomEditing?.history)for(const action of ["undo","redo"])ops.set("history."+action,historyOperation(action));
    if(pivot)for(const id of ["pivot.select","pivot.active","pivot.moveToActive"]){
      ops.set(id,{validate:a=>exact(a,[]),apply:()=>{const s=getState(),before=snapshot(),keys=atomRows();atomTransaction(false,()=>pivot.apply(id),()=>{const after=snapshot();return coordBound(s.manualPivot)&&stackSame(atomRows(),keys)&&["atoms","cell","origin","manualBonds","deletedBonds","atomGroups","nextGroupId","selectedAtoms","primarySelection","camera"].every(k=>JSON.stringify(after[k])===JSON.stringify(before[k]));});}});
    }
    if(cameraView)for(const id of ["camera.align","camera.fit"]){
      ops.set(id,{validate:a=>id==="camera.fit"?exact(a,[]):exact(a,["direction","up"])&&coordBound(a.direction)&&coordBound(a.up)&&Math.hypot(...a.direction)>1e-12&&Math.hypot(...a.up)>1e-12,
        apply:a=>{
          const s=getState(),before=snapshot(),keys=atomRows();
          atomTransaction(false,()=>cameraView.apply(id,a),()=>{
            const after=snapshot();
            return stackSame(atomRows(),keys)&&["atoms","cell","origin","manualBonds","deletedBonds","atomGroups","nextGroupId","selectedAtoms","primarySelection"].every(k=>JSON.stringify(after[k])===JSON.stringify(before[k]))&&
              coordBound(s.camera.target)&&Number.isFinite(s.camera.distance)&&s.camera.distance>0&&s.camera.quat.length===4&&s.camera.quat.every(Number.isFinite);
          },true);
        }});
    }
    if(structureLoad)ops.set("structure.load",{validate:a=>exact(a,["files"])&&Array.isArray(a.files)&&a.files.length>=1&&a.files.length<=4&&
      Array.from({length:a.files.length},(_,i)=>i).every(i=>own(a.files,i)&&exact(a.files[i],["name","text","format"])&&["xyz","cif"].includes(a.files[i].format)),
      apply:a=>{
        const s=getState(),previousKeys=new Set(atomRows());
        atomTransaction(true,()=>{structureLoad.apply(a.files);structureId="legacy-panel-"+newPopoutToken();},()=>{
          const c=s.config;
          return s.atoms.length>0&&s.atoms.length*c.repX*c.repY*c.repZ<=2000&&s.atoms.every(a=>atomEditing.known(a.symbol)&&coordBound(a.position))&&
            coordBound(s.origin)&&Array.isArray(s.cell)&&s.cell.length===3&&s.cell.every(coordBound)&&
            atomRows().every(k=>!previousKeys.has(k));
        });
      }});
    if(canvasSelection)for(const [id,n] of [["canvasPick",2],["canvasRect",4]]){
      ops.set("selection."+id,{validate:a=>exact(a,["points","mode"])&&Array.isArray(a.points)&&a.points.length===n&&
        Array.from({length:n},(_,i)=>i).every(i=>own(a.points,i)&&Number.isFinite(a.points[i])&&Math.abs(a.points[i])<=1e5)&&["replace","add","toggle"].includes(a.mode),
        apply:a=>{
          if(hasSource())return selectionTransaction(()=>canvasSelection.apply(id,a.points,a.mode));
          const s=getState(),before=snapshot(),keys=atomRows();
          atomTransaction(false,()=>canvasSelection.apply(id,a.points,a.mode),()=>{
            const after=snapshot();
            return JSON.stringify(atomRows())===JSON.stringify(keys)&&["atoms","cell","origin","manualBonds","deletedBonds","atomGroups","nextGroupId"].every(k=>JSON.stringify(after[k])===JSON.stringify(before[k]));
          });
        }});
    }
    if(quickDisplay)for(const id of ["cell","projection","label"]){
      const allowed=id==="cell"?null:id==="projection"?["orthographic","perspective"]:["none","symbol","number","both"];
      ops.set("quick."+id,{validate:a=>exact(a,["value"])&&(allowed?allowed.includes(a.value):typeof a.value==="boolean"),
        apply:a=>transaction(()=>{quickDisplay.apply(id,a.value);if(quickDisplay.read(id)!==a.value)throw Error("Quick display operation not applied");})});
    }
    const disposers=[];
    try{
      if(atomGesture)for(const id of ["builder.grabCommit",...(pivot?["pivot.commit"]:[])])disposers.push(commands.registerOwned({id,title:id,effect:"scene-write",inputSchema:commandSchema(id)},{readRevision,isBlocked:()=>!terminal||(id==="pivot.commit")!==(terminal==="pivotGrab")||!gestureAllowed("terminal",terminal)||!gestureValid()},{validate:a=>exact(a,[])&&!!terminal,apply:commitGesture}));
      for(const [id,op] of ops)disposers.push(commands.registerOwned({id,title:id,effect:id==="coordinate.load"?"read":"scene-write",inputSchema:commandSchema(id)},id.startsWith("camera.")?{readRevision,isBlocked:cameraBlocked}:["atom.pick","selection.clear","selection.canvasPick","selection.canvasRect"].includes(id)?selectionBoundary:ownerBoundary,op));
    }catch(e){for(const dispose of disposers.reverse())dispose();throw e;}
    registry=commands;
    return Object.freeze({readRevision,execute:(id,args,expected)=>commands.executeOwned(id,args,expected),
      subscribe:fn=>commands.subscribe(fn),list:()=>commands.list()});
  }
  // Read phase owns no committed model; reject any intervening legacy writer.
  async function readStructureFiles(read){
    if(!structureLoad||!registry||isBlocked())throw Error("Busy owner");
    reading=true;epoch++;
    try{
      const expected=readRevision(),files=await read();
      const current=readRevision();
      if(fatal||blocked()||Object.keys(expected).some(k=>expected[k]!==current[k]))throw Error("Stale structure read");
      reading=false;epoch++;
      if(!files.length)return null;
      return registry.executeOwned("structure.load",{files},readRevision());
    }finally{if(reading){reading=false;epoch++;}}
  }
  // Trusted local source adapter only. Bulk arrays stay in S; checkpoints keep references.
  function sourceCanWrite(){return !!sourceAccess&&!fatal&&!active&&!reading&&!gesture&&!cropCheckpoint&&!sourceAccess.blocked();}
  function sourceBusy(){return fatal||active||reading||!!gesture||!!sourceAccess?.blocked();}
  function commitSource(apply){
    const s=getState(),keys=atomRows(),oldId=structureId,oldAtoms=s.atoms,undo=s.undoStack.slice(),redo=s.redoStack.slice(),anchor=atomEditing.getAnchor();
    const small=["atoms","cell","origin","manualBonds","deletedBonds","atomGroups","nextGroupId","config","camera","manualPivot","selectedAtoms","primarySelection","pivotSelected","activePivotKey"];
    const saved=Object.fromEntries(small.map(k=>[k,structuredClone(s[k])]));
    const refs=["volumes","fields","isoMeshes","isoMeshCache","activeVolume","activeField","colorVolumeIndex"];
    const prior=Object.fromEntries(refs.map(k=>[k,s[k]])),entries={volumes:s.volumes.slice(),fields:s.fields.slice()};
    active=true;
    try{
      apply();
      const replaced=s.atoms!==oldAtoms;
      if(replaced){clearSelection();updateHighlight();updateSelection();atomEditing.refresh();}
      if(!stackSame(s.undoStack,undo)||!stackSame(s.redoStack,redo)||!coordBound(s.origin)||!Array.isArray(s.cell)||s.cell.length!==3||!s.cell.every(coordBound)||!s.atoms.every(a=>atomEditing.known(a.symbol)&&coordBound(a.position)))throw Error("Invalid source commit");
      if(replaced){structureId="legacy-panel-"+newPopoutToken();s.undoStack=[];s.redoStack=[];sourceAccess.historyChanged();}
      sourceEpoch++;epoch++;
    }catch(e){
      try{
        Object.assign(s,saved,prior);
        for(const k of ["volumes","fields"]){s[k].splice(0,s[k].length,...entries[k]);}
        structureId=oldId;bindKeys(s.atoms,keys);s.undoStack=undo;s.redoStack=redo;atomEditing.setAnchor(anchor);
        sourceAccess.restore();writeControls();rebuild();updateHighlight();updateSelection();atomEditing.refresh();sourceAccess.historyChanged();render();
        if(!stackSame(atomRows(),keys)||!stackSame(s.volumes,entries.volumes)||!stackSame(s.fields,entries.fields))throw Error("Source rollback mismatch");
        epoch++;
      }catch(_){fatal=true;}
      throw e;
    }finally{active=false;}
  }
  async function readSource(prepare,apply){
    if(!sourceCanWrite())throw Error("Busy source owner");
    reading=true;epoch++;
    try{
      const expected=readRevision(),obj=await prepare();
      const current=readRevision();
      if(fatal||gesture||sourceAccess.blocked()||Object.keys(expected).some(k=>expected[k]!==current[k]))throw Error("Stale source read");
      if(obj===null)return false;
      sourceAccess.validate(obj);
      commitSource(()=>apply(obj));return true;
    }finally{reading=false;epoch++;}
  }
  function clearSource(apply){
    if(!sourceCanWrite())throw Error("Busy source owner");
    commitSource(apply);
  }
  // The original crop math owns the subset; the common owner owns its lifetime and IDs.
  function previewStructureCrop(apply){
    if(typeof apply!=="function"||!sourceAccess||fatal||active||reading||gesture||sourceAccess.blocked())throw Error("Busy structure crop owner");
    const s=getState(),fields=["atoms","cell","origin","manualBonds","deletedBonds","atomGroups","nextGroupId","config","camera","manualPivot","selectedAtoms","primarySelection","pivotSelected","activePivotKey"];
    const saved=Object.fromEntries(fields.map(k=>[k,structuredClone(s[k])])),keys=atomRows(),undo=s.undoStack.slice(),redo=s.redoStack.slice(),prior=cropCheckpoint,bak=s._pqvStructureCropBackupV4,anchor=atomEditing.getAnchor(),id=structureId;
    const base=prior||{keys,groups:structuredClone(s.atomGroups),nextGroupId:s.nextGroupId,id,atoms:structuredClone(s.atoms)};
    let mapped=false;
    active=true;
    try{
      apply((indices,on)=>{
        if(!Array.isArray(indices)||indices.length!==s.atoms.length||new Set(indices).size!==indices.length||indices.some(i=>!Number.isInteger(i)||i<0||i>=base.keys.length)||indices.some((i,j)=>JSON.stringify(s.atoms[j])!==JSON.stringify(base.atoms[i])))throw Error("Invalid crop identity mapping");
        bindKeys(s.atoms,indices.map(i=>base.keys[i]));
        s.atomGroups=structuredClone(base.groups);s.nextGroupId=base.nextGroupId;
        cropCheckpoint=on?base:null;mapped=true;
      });
      if(!mapped&&prior)throw Error("Missing crop mapping");
      if(!stackSame(s.undoStack,undo)||!stackSame(s.redoStack,redo)||structureId!==id||!!s._pqvStructureCropBackupV4!==!!cropCheckpoint)throw Error("Unexpected crop commit");
      epoch++;
    }catch(e){
      try{
        Object.assign(s,saved);if(bak)s._pqvStructureCropBackupV4=bak;else delete s._pqvStructureCropBackupV4;
        cropCheckpoint=prior;structureId=id;bindKeys(s.atoms,keys);s.undoStack=undo;s.redoStack=redo;atomEditing.setAnchor(anchor);
        writeControls();rebuild();updateHighlight();updateSelection();atomEditing.refresh();sourceAccess.historyChanged();render();epoch++;
      }catch(_){fatal=true;}
      throw e;
    }finally{active=false;}
  }
  // Trusted legacy Frame/site actions share the existing rollback and history boundary.
  function legacyViewEdit(kind,args){
    if(isBlocked()||!cameraView)throw Error("Busy view owner");
    const frame=kind==="objectFrame",site=kind==="siteList"||kind==="sitePivot";
    if(!frame&&!site)throw Error("Unsupported legacy view operation");
    const s=getState();
    if(!coordBound(args?.position)||frame&&(!exact(args,["position","scale","distance"])||!Number.isFinite(args.scale)||args.scale<=0||!Number.isFinite(args.distance)||args.distance<=0)||
       site&&(!exact(args,["position","indices","move"])||typeof args.move!=="boolean"||!Array.isArray(args.indices)||args.indices.some(i=>!Number.isInteger(i)||!s.atoms[i])))throw Error("Invalid legacy view operation");
    const before=snapshot(),keys=atomRows();
    atomTransaction(false,()=>{
      if(frame){s.manualPivot=args.position.slice();s.config.orthoScale=args.scale;s.camera.distance=args.distance;}
      else{
        if(kind==="siteList")cameraView.selectSiteAtoms(args.indices);
        if(args.move){s.manualPivot=args.position.slice();s.config.pivotMode="custom";}
      }
      writeControls();render();
    },()=>{
      const after=snapshot();
      return stackSame(atomRows(),keys)&&["atoms","cell","origin","manualBonds","deletedBonds","atomGroups","nextGroupId"].every(k=>JSON.stringify(after[k])===JSON.stringify(before[k]))&&
        (frame||args.move?JSON.stringify(s.manualPivot)===JSON.stringify(args.position):JSON.stringify(s.manualPivot)===JSON.stringify(before.manualPivot))&&
        (frame?s.config.orthoScale===args.scale&&s.camera.distance===args.distance:JSON.stringify(s.camera)===JSON.stringify(before.camera))&&
        (kind==="siteList"?stackSame(atomEditing.selected().slice().sort((a,b)=>a-b),[...new Set(args.indices)].sort((a,b)=>a-b)):JSON.stringify(after.selectedAtoms)===JSON.stringify(before.selectedAtoms));
    });
    epoch++;return true;
  }
  // Only fixed local legacy operations may use this adapter; never register raw callbacks as commands.
  function legacyStructureEdit(kind,apply,expected=null){
    if(expected!==null&&JSON.stringify(expected)!==JSON.stringify(readRevision()))throw Error('Stale structure prepare');
    if(!["cell","group","ungroup","supercell","merge","groupStyle","demo","interfaceAppend","interfaceReplace","preparedReplace","preparedAppend","preserveRows","subset","reorder","bond","style"].includes(kind)||typeof apply!=="function"||isBlocked())throw Error("Busy or unsupported structure owner");
    const s=getState(),before=snapshot(),keys=atomRows();
    let value;
    const replacement=["demo","interfaceReplace","preparedReplace"].includes(kind);
    atomTransaction(["groupStyle","style"].includes(kind)?false:["demo","interfaceAppend","interfaceReplace","preparedReplace"].includes(kind)?true:"optional",()=>{
      value=apply();
      if(replacement)structureId="legacy-panel-"+newPopoutToken();
      if(kind==="preserveRows"){if(s.atoms.length!==keys.length||s.atoms.some((a,i)=>a.symbol!==before.atoms[i].symbol))throw Error("Invalid row correspondence");bindKeys(s.atoms,keys);}
    },()=>{
      const det=s.cell?.length===3&&s.cell[0][0]*(s.cell[1][1]*s.cell[2][2]-s.cell[1][2]*s.cell[2][1])-s.cell[0][1]*(s.cell[1][0]*s.cell[2][2]-s.cell[1][2]*s.cell[2][0])+s.cell[0][2]*(s.cell[1][0]*s.cell[2][1]-s.cell[1][1]*s.cell[2][0]);
      if(!coordBound(s.origin)||!Array.isArray(s.cell)||s.cell.length!==3||!s.cell.every(coordBound)||!Number.isFinite(det)||Math.abs(det)<1e-12||!s.atoms.every(a=>atomEditing.known(a.symbol)&&coordBound(a.position))||s.atoms.length*s.config.repX*s.config.repY*s.config.repZ>2000)return false;
      if(kind==="merge"||kind==="subset"){const remaining=atomRows();if(remaining.some(k=>!keys.includes(k)))return false;}
      else if(kind==="reorder"){if(!stackSame(atomRows().slice().sort(),keys.slice().sort()))return false;}
      else if(kind==="interfaceAppend"||kind==="preparedAppend"){const now=atomRows();if(now.length<keys.length||(kind==="interfaceAppend"&&now.length===keys.length)||!stackSame(now.slice(0,keys.length),keys)||JSON.stringify(s.atoms.slice(0,keys.length))!==JSON.stringify(before.atoms))return false;}
      else if(kind==="interfaceReplace"||kind==="preparedReplace"){if(!s.atoms.length||atomRows().some(k=>keys.includes(k)))return false;}
      else if(kind==="demo"){if(s.atoms.length!==7||atomRows().some(k=>keys.includes(k)))return false;}
      else if(kind!=="supercell"&&!stackSame(atomRows(),keys))return false;
      if(kind==="groupStyle"&&JSON.stringify(s.atoms)!==JSON.stringify(before.atoms))return false;
      return true;
    });
    epoch++;return value;
  }
  function panelOperations(kind,panel){
    const ops=operations(kind,panel);if(!registry)return ops;
    for(const [id,op] of ops)ops.set(id,{validate:op.validate,apply:(args,expected)=>{registry.executeOwned(id,args,expected);}});
    return ops;
  }
  return Object.freeze({readRevision,isBlocked,operations:panelOperations,atomRows:atomEditing?atomRows:null,
    captureHistory,restoreHistoryAtoms,restoreHistoryExtras,connectCommands,readStructureFiles,canStartGesture,beginGesture,previewGesture,finishGesture,previewCamera,canStartCamera,sourceCanWrite,sourceBusy,sourceStamp,readSource,clearSource,legacyStructureEdit,legacyViewEdit,previewStructureCrop,cropActive,cameraBlocked});
}
// Pair the trusted source and its exact clone before the original sanitization removes nodes.
// Tokens identify registered presentation operations, not caller-provided selectors or paths.
export function registerPanelFolds(srcPanel,clone,state){
  const map=new Map(),a=[srcPanel,...srcPanel.querySelectorAll("*")],b=[clone,...clone.querySelectorAll("*")];
  if(a.length!==b.length)throw Error("Panel clone structure mismatch");
  for(let i=1;i<a.length;i++){
    const x=a[i],y=b[i];
    if(x.tagName!==y.tagName)throw Error("Panel clone tag mismatch");
    const kind=x.tagName==="DETAILS"?"details":x.classList.contains("grp")?"group":null;
    if(!kind)continue;
    const token=newPopoutToken();y.dataset.pqcaFold=token;map.set(token,{node:x,kind});
  }
  state.folds=map;
}
// Same-origin trusted source clone is parent-owned; never interpret child-supplied HTML or selectors.
export function openLegacyPanel({local=window,kind,srcPanel,features,owner,copyStyles,renderClone,syncClone,onClose,status}){
  if(!["control","selection"].includes(kind)||!srcPanel||owner.isBlocked())return null;
  const token=newPopoutToken(),url=new URL("panel-"+kind+".html",local.location.href);
  url.hash=token;
  const peer=local.open(url.href,"_blank",features);
  if(!peer||peer===local)return null;
  const origin=local.location.origin,state={clone:null,folds:new Map()};
  let root=null,initialized=false,timer=null,host;
  function samePage(){try{return !peer.closed&&peer.location.origin===origin&&peer.location.pathname===url.pathname&&peer.location.hash===url.hash;}catch(_){return false;}}
  function cleanup(){local.clearInterval(timer);onClose(peer);}
  function syncAtomRows(rev){
    if(kind!=="selection"||!owner.atomRows||root.dataset.pqcaAtomDraft)return;
    const src=srcPanel.querySelector("#atomVisualList"),dst=state.clone?.querySelector("#atomVisualList");
    if(!src||!dst)return;
    const keys=owner.atomRows(),rows=[...src.querySelectorAll("tr[data-index]")];
    if(rows.length!==keys.length||rows.some((r,i)=>Number(r.dataset.index)!==i))throw Error("Original atom row mismatch");
    const signature=JSON.stringify([keys,src.innerHTML]);
    if(state.atomSignature!==signature||dst.querySelectorAll("tr[data-index]").length!==keys.length){
      const scroll=dst.scrollTop,left=dst.scrollLeft;dst.replaceChildren(...[...src.childNodes].map(n=>n.cloneNode(true)));dst.scrollTop=scroll;dst.scrollLeft=left;state.atomSignature=signature;
    }
    [...dst.querySelectorAll("tr[data-index]")].forEach((row,i)=>{if(row.dataset.pqcaAtom!==keys[i])row.dataset.pqcaAtom=keys[i];if(row.dataset.pqcaRevision!==rev)row.dataset.pqcaRevision=rev;});
  }
  function stamp(){
    // Keep the complete owner signature; publish only changed revision attributes.
    const rev=JSON.stringify(owner.readRevision());if(root.dataset.pqcaRevision!==rev)root.dataset.pqcaRevision=rev;
    if(kind==="selection"&&!root.dataset.pqcaCoordDraft&&root.dataset.pqcaCoordRevision!==rev)root.dataset.pqcaCoordRevision=rev;
    if(kind==="control"&&!root.dataset.pqcaBuilderDraft&&root.dataset.pqcaBuilderRevision!==rev)root.dataset.pqcaBuilderRevision=rev;
    syncAtomRows(rev);
    for(const id of Object.keys(displayRules)){
      const a=srcPanel.querySelector("#"+id),b=state.clone?.querySelector("#"+id);
      if(a&&b&&b.dataset.pqcaRevision!==rev&&(displayRules[id]==="boolean"?a.checked===b.checked:a.value===b.value))b.dataset.pqcaRevision=rev;
    }
  }
  const operations=owner.operations(kind,srcPanel);
  operations.set("panel.fold",{validate:a=>exact(a,["key","kind","open"])&&typeof a.key==="string"&&typeof a.open==="boolean"&&
    state.folds.get(a.key)?.kind===a.kind&&srcPanel.contains(state.folds.get(a.key).node),apply:a=>{
      const {node,kind}=state.folds.get(a.key);
      if(kind==="details")node.open=a.open;else{node.classList.toggle("grpCollapsed",!a.open);const b=node.querySelector(":scope > h4 .grpToggle");if(b)b.textContent=a.open?"−":"+";}
    }});
  operations.set("panel.refresh",{validate:a=>exact(a,[])&&initialized&&samePage(),apply:()=>{renderClone(peer,srcPanel,root,state);state.atomSignature=null;stamp();}});
  host=createPopoutHost({local,peer,origin,kind,token,operations,readRevision:owner.readRevision,
    isBlocked:()=>owner.isBlocked()||!samePage(),onClose:cleanup});
  timer=local.setInterval(()=>{
    if(peer.closed){host.dispose();return;}
    if(!host.ready)return;
    if(!samePage()){host.dispose();return;}
    try{
      if(!initialized){
        root=peer.document.getElementById("pqcaPopoutRoot");
        if(!root)throw Error("Original panel root missing");
        copyStyles(peer.document);renderClone(peer,srcPanel,root,state);stamp();initialized=true;
      }else if(peer.document.getElementById("pqcaPopoutLiveSync")?.checked&&!owner.isBlocked()){
        const draftIds=kind==="selection"&&root.dataset.pqcaCoordDraft?Object.values(coordFields).flat():kind==="control"&&root.dataset.pqcaBuilderDraft?builderFields:[];
        const draft=draftIds.map(id=>[id,state.clone.querySelector("#"+id)?.value]);
        syncClone(srcPanel,state.clone);for(const [id,value] of draft){const e=state.clone.querySelector("#"+id);if(e&&value!==undefined&&e.value!==value)e.value=value;}stamp();
      }
    }catch(e){status("Panel synchronization failed: "+e.message);host.dispose();}
  },350);
  return peer;
}
export function startLegacyPanelClient(local=window){
  const kind=local.location.pathname.endsWith("panel-control.html")?"control":"selection";
  const token=local.location.hash.slice(1),root=local.document.getElementById("pqcaPopoutRoot");
  if(!root||!local.opener)return;
  let refresh=false,timer=null,client,inFlight=null;const queued=[];
  const dispose=()=>{local.clearInterval(timer);root.removeEventListener("input",input);root.removeEventListener("change",change);root.removeEventListener("click",click);local.document.getElementById("pqcaPopoutRefreshBtn")?.removeEventListener("click",refreshClick);};
  client=createPopoutClient({local,peer:local.opener,origin:local.location.origin,kind,token,
    onClose:dispose,onAck:a=>{
      if(inFlight?.action.startsWith("coordinate.")||inFlight?.action==="panel.refresh"){if(a.code==="COMMITTED")delete root.dataset.pqcaCoordDraft;}
      if(inFlight?.action.startsWith("atom.")||inFlight?.action==="panel.refresh")delete root.dataset.pqcaAtomDraft;
      if(inFlight?.action.startsWith("builder.")||inFlight?.action==="panel.refresh"){if(a.code==="COMMITTED")delete root.dataset.pqcaBuilderDraft;}inFlight=null;
      if(refresh){refresh=false;if(a.code==="COMMITTED")queued.unshift({action:"panel.refresh",args:{},revision:null});}pump();
    }});
  function pump(){if(!queued.length)return;const q=queued[0];if(q.revision?client.commandAt(q.revision,q.action,q.args):client.command(q.action,q.args)){inFlight=q;queued.shift();}}
  function submit(action,args,node){if(queued.length>=32)return;let revision;try{revision=JSON.parse(node.dataset.pqcaRevision);}catch(_){return;}queued.push({action,args,revision});pump();}
  function input(e){if(!e.isTrusted||!root.contains(e.target))return;
    if(kind==="selection"&&Object.values(coordFields).flat().includes(e.target.id))root.dataset.pqcaCoordDraft="1";
    if(kind==="selection"&&e.target.closest("tr[data-pqca-atom]"))root.dataset.pqcaAtomDraft="1";
    if(kind==="control"&&builderFields.includes(e.target.id))root.dataset.pqcaBuilderDraft="1";
  }
  function change(e){
    if(!e.isTrusted)return;
    const el=e.target;
    if(!root.contains(el))return;
    if(kind==="control"&&builderFields.includes(el.id)){
      root.dataset.pqcaBuilderDraft="1";
      if(el.id==="builderElementSelect")root.querySelector("#builderSymbol").value=el.value;
      if(el.id==="builderSymbol"){const v=el.value.trim();el.value=v?v[0].toUpperCase()+v.slice(1).toLowerCase():v;const sel=root.querySelector("#builderElementSelect");if([...sel.options].some(o=>o.value===el.value))sel.value=el.value;}
      return;
    }
    const row=el.closest("tr[data-pqca-atom]");
    if(kind==="selection"&&row){
      const field=Object.keys(visualFields).find(k=>el.classList.contains(visualFields[k]));
      if(field){const value=field==="visible"?el.checked:field==="color"?el.value:el.value===""?NaN:Number(el.value);
        if(validVisual(field,value))submit("atom.visual",{key:row.dataset.pqcaAtom,field,value},row);else delete root.dataset.pqcaAtomDraft;
        return;}
    }
    if(!own(displayRules,el.id))return;
    const value=displayRules[el.id]==="boolean"?el.checked:el.value;
    if(validValue(el.id,value))submit("display."+el.id,{value},el);
  }
  function click(e){
    if(!e.isTrusted)return;
    const b=e.target.closest?.("button");
    if(kind==="selection"&&b&&root.contains(b)){
      const row=b.closest("tr[data-pqca-atom]");
      if(row&&b.classList.contains("atomVisualPick")){e.preventDefault();submit("atom.pick",{key:row.dataset.pqcaAtom,range:e.shiftKey},row);return;}
      if(own(toolbarButtons,b.id)){e.preventDefault();submit("atom."+toolbarButtons[b.id],{},root);return;}
    }
    if(kind==="control"&&b&&root.contains(b)&&own(builderButtons,b.id)){
      e.preventDefault();const action=builderButtons[b.id];let args={};
      if(action==="add"||action==="replace")args={symbol:root.querySelector("#builderSymbol").value};
      if(action==="move"||action==="duplicate"){const delta=["dupDx","dupDy","dupDz"].map(id=>{const v=root.querySelector("#"+id).value;return v===""?NaN:Number(v);});if(!coordBound(delta))return;args={delta};}
      try{const revision=JSON.parse(root.dataset.pqcaBuilderRevision);if(queued.length<32){queued.push({action:"builder."+action,args,revision});pump();}}catch(_){}return;
    }
    if(kind==="selection"&&b?.id==="clearSelectionBtn"&&root.contains(b)){e.preventDefault();submit("selection.clear",{},root);return;}
    if(kind==="selection"&&b&&root.contains(b)&&own(coordButtons,b.id)){
      e.preventDefault();const mode=coordButtons[b.id],values=coordFields[mode].map(id=>{const v=root.querySelector("#"+id)?.value;return v===""||v===undefined?NaN:Number(v);});
      if(!coordBound(values))return;
      try{const revision=JSON.parse(root.dataset.pqcaCoordRevision);if(queued.length<32){queued.push({action:"coordinate."+mode,args:{values},revision});pump();}}catch(_){}return;
    }
    if(kind==="selection"&&b?.id==="loadActiveCoordBtn"&&root.contains(b)){e.preventDefault();submit("coordinate.load",{},root);return;}
    const summary=e.target.closest?.("summary"),details=summary?.parentElement;
    if(details?.dataset.pqcaFold&&root.contains(details)&&!e.target.closest("button,input,select,textarea,a")){
      submit("panel.fold",{key:details.dataset.pqcaFold,kind:"details",open:!details.open},root);return;
    }
    const heading=e.target.closest?.(".grp h4"),group=heading?.parentElement;
    if(group?.dataset.pqcaFold&&root.contains(group)&&!e.target.closest(".helpBtn")){
      const open=group.classList.contains("grpCollapsed");group.classList.toggle("grpCollapsed",!open);
      const toggle=group.querySelector(":scope > h4 .grpToggle");if(toggle)toggle.textContent=open?"−":"+";
      submit("panel.fold",{key:group.dataset.pqcaFold,kind:"group",open},root);
    }
  }
  function refreshClick(e){if(e.isTrusted&&client.sync())refresh=true;}
  root.addEventListener("input",input);root.addEventListener("change",change);root.addEventListener("click",click);
  local.document.getElementById("pqcaPopoutRefreshBtn")?.addEventListener("click",refreshClick);
  timer=local.setInterval(()=>{pump();},350);
  client.start();
  return client;
}
