/* speck_bridge.js
 * Extracted from PQCrystalAnalyzer_speck_phase4_merged.html.
 * Contains PQCA.SpeckBridge and the Appearance / Rendering foldTab relocation patch.
 */

/* PQCA_SPECK_BRIDGE_NOHASH_V12_PHASE4_MERGED
 * Phase 4 features plus center-hotfix:
 * selected-atom transfer, explicit/manual bonds, subcell lines, supercell frame,
 * camera metadata, live sync, repeated postMessage fallback, localStorage fallback.
 */
(function(global){
  'use strict';
  const PQCA = global.PQCA = global.PQCA || {};
  const BRIDGE_VERSION = 'nohash-v12-phase4-merged';
  const STORAGE_KEY = 'PQCA_SPECK_PAYLOAD_V1';
  const DEFAULT_SPECK_URL = './vendor/speck/index.html';

  function $(id){ return document.getElementById(id); }
  function report(message){
    try{ if(typeof global.msg === 'function') global.msg(message); }catch(_){ }
    const status = $('pqcaSpeckStatus');
    if(status) status.textContent = message;
    try{ console.log('[PQCA SpeckBridge]', message); }catch(_){ }
  }
  function safeScene(){
    if(!global.pqcaLegacyWriterBoundary||global.pqcaLegacyWriterBoundary.cropActive()||global.pqcaSourceBoundary?.busy())throw Error('Busy structure owner');
    if(typeof global.sceneJSON === 'function') return global.sceneJSON();
    throw new Error('sceneJSON() is not available. Load or initialize a structure first.');
  }
  function cloneVec3(v,fallback){ fallback=fallback||[0,0,0]; return Array.isArray(v)?[Number(v[0])||0,Number(v[1])||0,Number(v[2])||0]:fallback.slice(); }
  function cloneCell(scene){
    const cell = Array.isArray(scene.cell) ? scene.cell : [[1,0,0],[0,1,0],[0,0,1]];
    return cell.slice(0,3).map((v,i)=>cloneVec3(v, i===0?[1,0,0]:i===1?[0,1,0]:[0,0,1]));
  }
  function numInput(id, fallback){ const el=$(id); const x=el?Number(el.value):fallback; return Number.isFinite(x)?x:fallback; }
  function checked(id, fallback){ const el=$(id); return el?!!el.checked:!!fallback; }
  function valueOf(id, fallback){ const el=$(id); return el && el.value != null ? el.value : fallback; }
  function bridgeOptions(){
    return {
      showCell: checked('showCell', true),
      showSubcellLines: checked('pqcaSpeckSubcellLines', checked('showSubcellLines', false)),
      selectedOnly: checked('pqcaSpeckSelectedOnly', false),
      explicitBonds: checked('pqcaSpeckExplicitBonds', true),
      liveSync: checked('pqcaSpeckLiveSync', false),
      syncCamera: checked('pqcaSpeckSyncCamera', true),
      centerMode: valueOf('pqcaSpeckCenterMode', 'cell'),
      bondAuto: true,
      repX: Math.max(1, Math.floor(numInput('pqcaSpeckRepX', numInput('repX', 1)))),
      repY: Math.max(1, Math.floor(numInput('pqcaSpeckRepY', numInput('repY', 1)))),
      repZ: Math.max(1, Math.floor(numInput('pqcaSpeckRepZ', numInput('repZ', 1)))),
      sourceRenderer:'PQCrystalAnalyzer'
    };
  }
  function selectedBaseIndexSet(){
    const set = new Set();
    try{
      if(global.S && Array.isArray(global.S.selectedAtoms)) global.S.selectedAtoms.forEach(s=>{ if(Number.isInteger(s.baseIndex)) set.add(s.baseIndex); });
    }catch(_){ }
    return set;
  }
  function atomList(scene, options){
    const selected = selectedBaseIndexSet();
    const useSelected = options.selectedOnly && selected.size > 0;
    const atoms = Array.isArray(scene.atoms) ? scene.atoms : [];
    const out = [];
    atoms.forEach(function(a, i){
      if(useSelected && !selected.has(i)) return;
      out.push({id:out.length+1, sourceIndex:i, symbol:String(a.symbol||'X'), position:cloneVec3(a.position,[0,0,0]), groupId:a.groupId == null ? null : a.groupId});
    });
    return out;
  }
  function atomIndexMap(atoms){ const map=new Map(); atoms.forEach((a,i)=>map.set(a.sourceIndex,i)); return map; }
  function explicitBonds(scene, atoms, options){
    if(!options.explicitBonds) return [];
    const map = atomIndexMap(atoms);
    const bonds = [];
    (Array.isArray(scene.manualBonds)?scene.manualBonds:[]).forEach(function(b){
      if(!Array.isArray(b) || b.length < 2) return;
      const a = map.get(Number(b[0])), c = map.get(Number(b[1]));
      if(a == null || c == null || a === c) return;
      bonds.push({a:a, b:c, kind:'manual', periodic:false});
    });
    return bonds;
  }
  function add(a,b){ return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
  function scale(a,s){ return [a[0]*s, a[1]*s, a[2]*s]; }
  function addLine(lines,p,q){ lines.push({from:p.slice(0,3), to:q.slice(0,3)}); }
  function latticeLines(cell, origin, options){
    const a=cell[0], b=cell[1], c=cell[2], o=origin, rx=options.repX||1, ry=options.repY||1, rz=options.repZ||1, lines=[];
    function corner(i,j,k){ return add(o, add(add(scale(a,i), scale(b,j)), scale(c,k))); }
    function unit(i0,j0,k0,i1,j1,k1){
      const p000=corner(i0,j0,k0), p100=corner(i1,j0,k0), p010=corner(i0,j1,k0), p001=corner(i0,j0,k1), p110=corner(i1,j1,k0), p101=corner(i1,j0,k1), p011=corner(i0,j1,k1), p111=corner(i1,j1,k1);
      addLine(lines,p000,p100); addLine(lines,p000,p010); addLine(lines,p000,p001); addLine(lines,p100,p110); addLine(lines,p100,p101); addLine(lines,p010,p110); addLine(lines,p010,p011); addLine(lines,p001,p101); addLine(lines,p001,p011); addLine(lines,p110,p111); addLine(lines,p101,p111); addLine(lines,p011,p111);
    }
    if(options.showSubcellLines){ for(let i=0;i<rx;i++)for(let j=0;j<ry;j++)for(let k=0;k<rz;k++)unit(i,j,k,i+1,j+1,k+1); }
    else unit(0,0,0,rx,ry,rz);
    return lines;
  }
  function transferId(){ return 'pqca-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2); }
  function buildPayload(){
    const scene = safeScene();
    const opts = bridgeOptions();
    if(![opts.repX,opts.repY,opts.repZ].every(Number.isSafeInteger))throw Error('Invalid Speck frame');
    if(opts.showSubcellLines&&[opts.repX,opts.repY,opts.repZ].some(v=>v!==1))throw Error('Repeated subcell line export unavailable in this preview (work budget not established).');
    const cell = cloneCell(scene);
    const origin = cloneVec3(scene.origin,[0,0,0]);
    const atoms = atomList(scene, opts);
    const now = Date.now();
    return {type:'PQCA_SPECK_CRYSTAL', schemaVersion:4, bridgeVersion:BRIDGE_VERSION, transferId:transferId(), createdAt:new Date(now).toISOString(), createdAtMs:now, expiresAtMs:now+60000, source:'PQCrystalAnalyzer', transfer:'postMessage/localStorage-nohash-handshake', crystal:{cell:cell, origin:origin, atoms:atoms, bonds:explicitBonds(scene, atoms, opts)}, lattice:{lines:latticeLines(cell, origin, opts)}, options:opts, camera:opts.syncCamera ? scene.camera || null : null, scene:scene};
  }
  function downloadText(filename, text){ const blob=new Blob([text],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(url); a.remove();},0); }
  function exportJson(){ try{const payload=buildPayload(); downloadText('pqca_speck_payload.json', JSON.stringify(payload,null,2)); report('Exported speck JSON. atoms=' + payload.crystal.atoms.length + ', bonds=' + payload.crystal.bonds.length);return true;}catch(e){report('Speck export refused: '+e.message);return false;} }
  function transferUnavailable(){report('Speck transfer unavailable in this preview (future Speck Crystal connection).');return false;}
  function sendToSpeck(){return transferUnavailable();}
  function pingSpeck(){return transferUnavailable();}
  function clearPending(){try{global.localStorage.removeItem(STORAGE_KEY);}catch(_){} report('Cleared pending speck payload.');}
  function installUi(){
    const html='<span class="subTitle">&lt;Speck bridge&gt;</span><button id="sendToSpeckBtn" type="button">Send to speck</button><button id="exportSpeckJsonBtn" type="button">Export speck JSON</button><button id="clearSpeckPendingBtn" type="button">Clear pending</button><button id="pingSpeckBtn" type="button">Ping speck</button><label>speck URL <input id="pqcaSpeckUrl" type="text" value="'+DEFAULT_SPECK_URL+'" style="width:14em"></label><label><input id="pqcaSpeckSelectedOnly" type="checkbox"> selected only</label><label><input id="pqcaSpeckExplicitBonds" type="checkbox" checked> explicit bonds</label><label><input id="pqcaSpeckSubcellLines" type="checkbox"> subcell lines</label><label>frame <input class="miniNum" id="pqcaSpeckRepX" type="number" min="1" step="1" value="1"> × <input class="miniNum" id="pqcaSpeckRepY" type="number" min="1" step="1" value="1"> × <input class="miniNum" id="pqcaSpeckRepZ" type="number" min="1" step="1" value="1"></label><label>center <select id="pqcaSpeckCenterMode"><option selected value="cell">cell</option><option value="atoms">atoms</option><option value="none">none</option></select></label><label><input id="pqcaSpeckSyncCamera" type="checkbox" checked> camera metadata</label><label><input id="pqcaSpeckLiveSync" type="checkbox"> live sync</label><span class="small" id="pqcaSpeckStatus">Phase 4 merged bridge: ready.</span>';
    let row=$('pqcaSpeckBridgeControls');
    if(!row){ row=document.createElement('div'); row.className='subgrp'; row.id='pqcaSpeckBridgeControls'; const anchor=$('exportSceneBtn'); const parent=anchor&&anchor.parentElement?anchor.parentElement:document.querySelector('.appToolbar'); if(parent) parent.appendChild(row); }
    row.innerHTML=html;
    $('sendToSpeckBtn').onclick=sendToSpeck; $('exportSpeckJsonBtn').onclick=exportJson; $('clearSpeckPendingBtn').onclick=clearPending; $('pingSpeckBtn').onclick=pingSpeck;
    ['X','Y','Z'].forEach(function(axis){ const src=$('rep'+axis), dst=$('pqcaSpeckRep'+axis); if(src&&dst) dst.value=src.value||'1'; });
    $('pqcaSpeckLiveSync').addEventListener('change',()=>{if($('pqcaSpeckLiveSync').checked)transferUnavailable();});
    report('Speck bridge controls installed: ' + BRIDGE_VERSION + '.');
  }
  // No transfer timer, message receiver, popup or storage writer in the preview.
  PQCA.SpeckBridge={version:BRIDGE_VERSION, storageKey:STORAGE_KEY, buildPayload:buildPayload, sendToSpeck:sendToSpeck, exportJson:exportJson, clearPending:clearPending, pingSpeck:pingSpeck, installUi:installUi};
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', installUi); else installUi();
})(window);

/* --- Appearance / Rendering foldTab relocation patch --- */

/* PQCA_SPECK_BRIDGE_APPEARANCE_FOLDTAB_PATCH_V1
 * Moves the existing Phase 4 Speck bridge controls into
 * Appearance / Rendering as a standard collapsible foldTab.
 */
(function(global){
  'use strict';
  const PATCH_VERSION = 'speck-appearance-foldtab-ui-v1';

  function byId(id){ return document.getElementById(id); }
  function findAppearanceGrid(){
    const groups = Array.from(document.querySelectorAll('#controlPanel .grp'));
    for (let i = 0; i < groups.length; i++) {
      const h = groups[i].querySelector('h4');
      if (h && /Appearance\s*\/\s*Rendering/i.test(h.textContent || '')) {
        return groups[i].querySelector('.grid') || groups[i];
      }
    }
    return null;
  }
  function ensureFoldTab(grid){
    let details = byId('pqcaSpeckBridgeFoldTab');
    if (details) return details;
    details = document.createElement('details');
    details.className = 'foldTab';
    details.id = 'pqcaSpeckBridgeFoldTab';
    details.open = false;
    const summary = document.createElement('summary');
    summary.textContent = 'Speck bridge';
    const body = document.createElement('div');
    body.className = 'foldTabBody';
    body.id = 'pqcaSpeckBridgeControls';
    details.appendChild(summary);
    details.appendChild(body);

    const rendererTab = Array.from(grid.querySelectorAll(':scope > details.foldTab'))
      .find(d => /Renderer/i.test((d.querySelector('summary') || {}).textContent || ''));
    if (rendererTab && rendererTab.nextSibling) grid.insertBefore(details, rendererTab.nextSibling);
    else grid.appendChild(details);
    return details;
  }
  function removeDuplicateSubTitle(container){
    const title = container.querySelector('.subTitle');
    if (title && /Speck\s*bridge/i.test(title.textContent || '')) title.remove();
  }
  function relocateSpeckBridgeControls(){
    const grid = findAppearanceGrid();
    if (!grid) return false;

    let controls = byId('pqcaSpeckBridgeControls');
    if (!controls && global.PQCA && global.PQCA.SpeckBridge && typeof global.PQCA.SpeckBridge.installUi === 'function') {
      try { global.PQCA.SpeckBridge.installUi(); } catch (e) { console.warn('Speck bridge installUi failed before relocation:', e); }
      controls = byId('pqcaSpeckBridgeControls');
    }
    if (!controls) return false;

    const details = ensureFoldTab(grid);
    const body = details.querySelector('.foldTabBody');
    if (!body) return false;

    if (controls !== body) {
      while (controls.firstChild) body.appendChild(controls.firstChild);
      controls.remove();
      body.id = 'pqcaSpeckBridgeControls';
    }
    removeDuplicateSubTitle(body);
    body.dataset.pqcaSpeckUiPatch = PATCH_VERSION;
    details.dataset.pqcaSpeckUiPatch = PATCH_VERSION;
    return true;
  }
  function patchInstallUi(){
    const bridge = global.PQCA && global.PQCA.SpeckBridge;
    if (!bridge || typeof bridge.installUi !== 'function' || bridge.__appearanceFoldTabPatched) return false;
    const originalInstallUi = bridge.installUi;
    bridge.installUi = function(){
      const ret = originalInstallUi.apply(this, arguments);
      setTimeout(relocateSpeckBridgeControls, 0);
      return ret;
    };
    bridge.__appearanceFoldTabPatched = PATCH_VERSION;
    return true;
  }
  function init(){
    patchInstallUi();
    relocateSpeckBridgeControls();
    setTimeout(function(){ patchInstallUi(); relocateSpeckBridgeControls(); }, 50);
    setTimeout(function(){ patchInstallUi(); relocateSpeckBridgeControls(); }, 300);
    setTimeout(function(){ patchInstallUi(); relocateSpeckBridgeControls(); }, 1000);
  }
  global.PQCA = global.PQCA || {};
  global.PQCA.SpeckBridgeUiPatch = {version: PATCH_VERSION, relocate: relocateSpeckBridgeControls, patchInstallUi: patchInstallUi};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
