// U1 same-origin command boundary; no DOM, viewer state, or bulk field ownership.
export const PROTOCOL = 1;
const KINDS = new Set(["control", "selection", "slice"]);
const CODES = new Set(["COMMITTED", "STALE_STATE", "BUSY", "INVALID_ARGUMENT", "UNAVAILABLE"]);
const MAX_COMMAND_BYTES = 65536;
const exact = (o, keys) => o !== null && typeof o === "object" &&
  (Object.getPrototypeOf(o) === Object.prototype || Object.getPrototypeOf(o) === null) &&
  Object.keys(o).length === keys.length && keys.every(k => Object.hasOwn(o, k));
const counter = x => Number.isSafeInteger(x) && x >= 0;
const tokenOK = x => typeof x === "string" && /^[a-f0-9]{32}$/.test(x);
const revisionOK = x => exact(x, ["structureId", "revision", "stateEpoch"]) &&
  typeof x.structureId === "string" && x.structureId.length > 0 && x.structureId.length <= 256 &&
  counter(x.revision) && counter(x.stateEpoch);
const sameRevision = (a,b) => revisionOK(a) && revisionOK(b) &&
  a.structureId === b.structureId && a.revision === b.revision && a.stateEpoch === b.stateEpoch;
function bounded(value) {
  let remaining = MAX_COMMAND_BYTES;
  const seen = new Set();
  const walk = (x, depth) => {
    if (depth > 16 || (remaining -= 8) < 0) return false;
    if (x === null || typeof x === "boolean") return true;
    if (typeof x === "number") return Number.isFinite(x);
    if (typeof x === "string") return (remaining -= x.length * 3) >= 0;
    if (typeof x !== "object" || seen.has(x)) return false;
    seen.add(x);
    if (Array.isArray(x)) {
      if (x.length > remaining / 8) return false;
      for (const v of x) if (!walk(v, depth+1)) return false;
      return true;
    }
    if (Object.getPrototypeOf(x) !== Object.prototype && Object.getPrototypeOf(x) !== null) return false;
    for (const k of Object.keys(x)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype" ||
          (remaining -= k.length * 3) < 0 || !walk(x[k],depth+1)) return false;
    }
    return true;
  };
  return walk(value,0) && new TextEncoder().encode(JSON.stringify(value)).length <= MAX_COMMAND_BYTES;
}
export function newPopoutToken(crypto = globalThis.crypto) {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,"0")).join("");
}
function checkBinding({local,peer,origin,kind,token}) {
  if (!local || !peer || local === peer || !KINDS.has(kind) || !tokenOK(token) ||
      typeof origin !== "string" || !/^https?:\/\//.test(origin) ||
      new URL(origin).origin !== origin || local.location.origin !== origin)
    throw new Error("Invalid popout binding");
}
const envelope = (kind,token,type,seq) => ({protocol:PROTOCOL,kind,token,type,seq});
function matches(e,peer,origin,kind,token) {
  const d=e.data;
  return e.source === peer && e.origin === origin && d && d.protocol === PROTOCOL &&
    d.kind === kind && d.token === token && counter(d.seq) && d.seq > 0;
}
// The supplied registry must contain reviewed semantic operations, never selectors or event names.
// apply must be synchronous and transactional; the owner provides rollback and revision tracking.
export function createPopoutHost({local,peer,origin,kind,token,operations,readRevision,isBlocked,onClose=()=>{}}) {
  checkBinding({local,peer,origin,kind,token});
  if (!(operations instanceof Map) || typeof readRevision !== "function" || typeof isBlocked !== "function")
    throw new Error("Missing operation owner");
  const registry = new Map(operations);
  for (const [name, op] of registry)
    if (typeof name !== "string" || typeof op?.validate !== "function" || typeof op?.apply !== "function")
      throw new Error("Invalid operation registry");
  let incoming=0, outgoing=0, ready=false, closed=false, busy=false, timer, handshakeTimer;
  function dispose() {
    if (closed) return;
    closed=true; ready=false;
    local.removeEventListener("message",receive);
    local.removeEventListener("pagehide",dispose);
    local.clearInterval(timer); local.clearTimeout(handshakeTimer);
    onClose();
  }
  function send(type, data) {
    if (closed || peer.closed) { dispose(); return; }
    try { peer.postMessage({...envelope(kind,token,type,++outgoing),...data},origin); }
    catch (_) { dispose(); }
  }
  function ack(request,code) {
    let revision=null;
    try { const r=readRevision(); if (revisionOK(r)) revision={...r}; } catch (_) {}
    send("ACK",{request,code,revision});
  }
  function receive(e) {
    if (closed || peer.closed) { dispose(); return; }
    if (!matches(e,peer,origin,kind,token)) return;
    const d=e.data, head=["protocol","kind","token","type","seq"];
    if (d.seq !== incoming+1 || !bounded(d)) return;
    if (d.type === "READY" && exact(d,head) && !ready) {
      incoming=d.seq; ready=true; local.clearTimeout(handshakeTimer); ack(d.seq,"COMMITTED"); return;
    }
    if (!ready) return;
    if (d.type === "CLOSED" && exact(d,head)) { incoming=d.seq; dispose(); return; }
    if (d.type === "SYNC" && exact(d,head)) { incoming=d.seq; ack(d.seq,"COMMITTED"); return; }
    if (d.type !== "COMMAND" || !exact(d,[...head,"expected","action","args"])) return;
    incoming=d.seq;
    const op=registry.get(d.action);
    if (!op || !revisionOK(d.expected)) { ack(d.seq,"INVALID_ARGUMENT"); return; }
    try {
      if (busy || isBlocked(d.action)) { ack(d.seq,"BUSY"); return; }
      if (!sameRevision(d.expected,readRevision())) { ack(d.seq,"STALE_STATE"); return; }
      if (!op.validate(d.args)) { ack(d.seq,"INVALID_ARGUMENT"); return; }
      busy=true;
      const result=op.apply(d.args,d.expected);
      if (result !== undefined) throw new Error("Operation must return synchronously without a value");
      ack(d.seq,"COMMITTED");
    } catch (_) { ack(d.seq,"UNAVAILABLE"); }
    finally { busy=false; }
  }
  local.addEventListener("message",receive);
  local.addEventListener("pagehide",dispose);
  timer=local.setInterval(()=>{if(peer.closed)dispose();},350);
  handshakeTimer=local.setTimeout(()=>{if(!ready)dispose();},5000);
  return Object.freeze({dispose,get ready(){return ready;},get closed(){return closed;}});
}
// No automatic retries. Timeout means outcome unknown; re-open a session before further commands.
export function createPopoutClient({local,peer,origin,kind,token,onAck=()=>{},onClose=()=>{}}) {
  checkBinding({local,peer,origin,kind,token});
  let outgoing=0,incoming=0,pending=null,revision=null,closed=false,ready=false,timeout,timer;
  function dispose() {
    if(closed)return;
    closed=true; ready=false; pending=null;
    local.clearTimeout(timeout); local.clearInterval(timer);
    local.removeEventListener("message",receive);
    local.removeEventListener("pagehide",close);
    onClose();
  }
  function close() {
    try { if(!closed && !peer.closed) peer.postMessage(envelope(kind,token,"CLOSED",++outgoing),origin); }
    finally { dispose(); }
  }
  function send(type,extra={}) {
    if(closed || peer.closed || pending!==null)return false;
    const msg={...envelope(kind,token,type,outgoing+1),...extra};
    if(!bounded(msg))return false;
    pending=++outgoing;
    timeout=local.setTimeout(()=>{const request=pending;dispose();onAck({request,code:"TIMEOUT",revision:null});},5000);
    try { peer.postMessage(msg,origin); } catch (_) { dispose(); return false; }
    return true;
  }
  function receive(e) {
    if(closed || !matches(e,peer,origin,kind,token))return;
    const d=e.data;
    if(!bounded(d) || !exact(d,["protocol","kind","token","type","seq","request","code","revision"]) ||
       d.type!=="ACK" || d.seq!==incoming+1 || d.request!==pending || !CODES.has(d.code) ||
       !(d.revision===null || revisionOK(d.revision)))return;
    incoming=d.seq; pending=null; local.clearTimeout(timeout);
    revision=d.revision===null?null:{...d.revision}; ready=revision!==null;
    onAck({request:d.request,code:d.code,revision:revision&&{...revision}});
  }
  local.addEventListener("message",receive);
  local.addEventListener("pagehide",close);
  timer=local.setInterval(()=>{if(peer.closed)dispose();},350);
  return Object.freeze({
    start:()=>outgoing===0&&send("READY"),
    sync:()=>outgoing>0&&send("SYNC"),
    command:(action,args)=>ready&&typeof action==="string"&&send("COMMAND",{expected:{...revision},action,args}),
    // Bind an action to the actual snapshot displayed by the caller, not a newer SYNC ACK.
    commandAt:(expected,action,args)=>ready&&revisionOK(expected)&&typeof action==="string"&&send("COMMAND",{expected:{...expected},action,args}),
    close,dispose,get ready(){return ready;},get closed(){return closed;}
  });
}
