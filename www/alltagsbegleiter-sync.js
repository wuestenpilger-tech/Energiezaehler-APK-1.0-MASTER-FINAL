(()=>{
'use strict';
const SCHEMA=13;
const FORMAT='wegbegleiter-gesamtbackup';
const LEGACY_FORMATS=new Set(['alltagsbegleiter-backup','alltagsschrank-backup','digitales-kloster-backup','vorsicherung']);
const META_KEY='wegbegleiter.sync.meta.v13';
const BACKUP_PREFIX='wegbegleiter.localbackup.v13.';
const DEVICE_KEY='wegbegleiter.device.id.v13';
const OLD_DEVICE_KEYS=['wegbegleiter.device.id.v12','alltagsbegleiter.device.id.v11'];

function uuid(){
  if(window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'dev-'+Date.now()+'-'+Math.random().toString(36).slice(2);
}
function deviceId(){
  let id=localStorage.getItem(DEVICE_KEY);
  if(!id){
    for(const key of OLD_DEVICE_KEYS){id=localStorage.getItem(key);if(id)break;}
  }
  if(!id) id=uuid();
  localStorage.setItem(DEVICE_KEY,id);
  return id;
}
function isInternalKey(k){
  if(!k || k===META_KEY) return true;
  const internalPrefixes=[
    BACKUP_PREFIX,
    'wegbegleiter.localbackup.',
    'alltagsbegleiter.localbackup.',
    'alltagsschrank.localbackup.'
  ];
  if(internalPrefixes.some(prefix=>k.startsWith(prefix))) return true;
  // Alte technische Spiegel enthalten große Kopien der eigentlichen Nutzdaten
  // und dürfen nicht erneut in eine Gesamtsicherung eingebettet werden.
  return k==='alltagsschrank.shared.v3' ||
         k==='alltagsschrank.last_change.v3' ||
         k.startsWith('wegbegleiter.sync.internal.');
}
function collect(){
  const data={};
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(isInternalKey(k)) continue;
    data[k]=localStorage.getItem(k);
  }
  return data;
}
function parseMaybe(v){try{return JSON.parse(v)}catch(e){return v}}
function stableString(v){try{return JSON.stringify(v)}catch(e){return String(v)}}
function mergeArrays(a,b){
  const result=[],seen=new Set();
  [...a,...b].forEach(x=>{const key=stableString(x);if(!seen.has(key)){seen.add(key);result.push(x)}});
  return result;
}
function mergeObjects(a,b){
  const out={...a};
  Object.keys(b).forEach(k=>{
    if(!(k in out)){out[k]=b[k];return}
    const av=out[k],bv=b[k];
    if(Array.isArray(av)&&Array.isArray(bv)) out[k]=mergeArrays(av,bv);
    else if(av&&bv&&typeof av==='object'&&typeof bv==='object') out[k]=mergeObjects(av,bv);
    else out[k]=bv;
  });
  return out;
}
function mergeValue(existing,incoming){
  if(existing==null) return String(incoming);
  const a=parseMaybe(existing),b=parseMaybe(incoming);
  let merged;
  if(Array.isArray(a)&&Array.isArray(b)) merged=mergeArrays(a,b);
  else if(a&&b&&typeof a==='object'&&typeof b==='object') merged=mergeObjects(a,b);
  else merged=b;
  return typeof merged==='string'?merged:JSON.stringify(merged);
}
const IMPORTANT_DATA_KEYS={
  termine:'digitales_kloster.arzttermine.v1',
  geburtstage:'alltagsbegleiter.geburtstage.v1',
  aufgaben:'alltagsbegleiter.aufgaben.v1',
  kalender:'wegbegleiter.kalender.v1'
};
function dataCheck(data){
  const result={};
  Object.entries(IMPORTANT_DATA_KEYS).forEach(([name,key])=>{
    if(Object.prototype.hasOwnProperty.call(data,key)){
      const value=parseMaybe(data[key]);
      result[name]={included:true,entries:Array.isArray(value)?value.length:null,key};
    }else result[name]={included:false,entries:0,key};
  });
  return result;
}
function moduleSummary(data){
  const keys=Object.keys(data);
  const groups={
    'Organisation':['termin','geburt','task','aufgab','kalender','calendar','notiz'],
    'Medikamente & Routinen':['medik','routine','blutdruck','apnoe','training'],
    'Gesundheit':['gewicht','labor','impf','vorsorge','energie','nordic'],
    'Praxis & Timer':['reiki','klang','stille','timer','wecker'],
    'Persönliches':['lebens','impuls']
  };
  const found={};
  for(const [name,needles] of Object.entries(groups)){
    const matches=keys.filter(k=>needles.some(n=>k.toLowerCase().includes(n)));
    if(matches.length) found[name]=matches.length;
  }
  return found;
}
function snapshot(reason='manual'){
  const data=collect();
  return {
    format:FORMAT,
    schema:SCHEMA,
    appName:'Wegbegleiter',
    appVersion:'App 1 HTML 2.31',
    exportedAt:new Date().toISOString(),
    sourceDevice:deviceId(),
    reason,
    statistics:{storageKeys:Object.keys(data).length,modules:moduleSummary(data),organisationCheck:dataCheck(data)},
    data
  };
}
function localBackup(reason='automatic'){
  const key=BACKUP_PREFIX+new Date().toISOString().replace(/[:.]/g,'-');
  const payload=snapshot(reason);
  try{
    localStorage.setItem(key,JSON.stringify(payload));
    const backups=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(BACKUP_PREFIX)) backups.push(k)}
    backups.sort().reverse().slice(7).forEach(k=>localStorage.removeItem(k));
  }catch(e){}
  return payload;
}
function normalizePayload(payload){
  if(!payload || typeof payload!=='object') throw new Error('Die Datei enthält keine gültige Sicherung.');
  if(payload.format==='digitales-kloster-encrypted') throw new Error('Diese Datei ist verschlüsselt. Bitte über „Verschlüsselte Sicherung“ importieren.');
  if(payload.format===FORMAT && payload.data && typeof payload.data==='object') return payload;
  if(LEGACY_FORMATS.has(payload.format) && payload.data && typeof payload.data==='object') return {...payload,format:FORMAT};
  if(payload.data && typeof payload.data==='object') return {...payload,format:FORMAT};
  // Alte reine Schlüssel/Wert-Sicherung
  const values=Object.values(payload);
  if(values.length && values.every(v=>typeof v==='string'||v===null)) return {format:FORMAT,schema:0,exportedAt:null,data:payload};
  throw new Error('Die Datei ist keine erkannte Wegbegleiter-Gesamtsicherung.');
}
function applyPayload(rawPayload,mode='merge'){
  const payload=normalizePayload(rawPayload);
  localBackup('vor-import');
  if(mode==='replace'){
    const keepDevice=deviceId();
    const remove=[];
    for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&!k.startsWith(BACKUP_PREFIX))remove.push(k)}
    remove.forEach(k=>localStorage.removeItem(k));
    localStorage.setItem(DEVICE_KEY,keepDevice);
  }
  let imported=0;
  Object.entries(payload.data).forEach(([k,v])=>{
    if(k===DEVICE_KEY || k.startsWith(BACKUP_PREFIX) || k.startsWith('alltagsbegleiter.localbackup.')) return;
    if(mode==='merge') localStorage.setItem(k,mergeValue(localStorage.getItem(k),v));
    else localStorage.setItem(k,String(v));
    imported++;
  });
  const meta={schema:SCHEMA,importedAt:new Date().toISOString(),sourceDevice:payload.sourceDevice||null,sourceExportedAt:payload.exportedAt||null,mode,importedKeys:imported};
  localStorage.setItem(META_KEY,JSON.stringify(meta));
  return meta;
}
function download(payload,filename){
  const content=JSON.stringify(payload,null,2);
  if(window.AlltagsbegleiterFiles && window.AlltagsbegleiterFiles.isNative) return window.AlltagsbegleiterFiles.saveText(filename,content);
  if(window.AndroidApp && typeof window.AndroidApp.saveTextFile==='function'){
    return new Promise((resolve,reject)=>{const previous=window.__alltagsbegleiterFileSaved;window.__alltagsbegleiterFileSaved=()=>{try{if(typeof previous==='function')previous()}finally{resolve(true)}};try{window.AndroidApp.saveTextFile(filename,content)}catch(err){reject(err)}});
  }
  const blob=new Blob([content],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);return Promise.resolve(true);
}
function dailyBackup(){
  const key='wegbegleiter.dailybackup.date.v13',today=new Date().toISOString().slice(0,10);
  if(localStorage.getItem(key)!==today){localBackup('taeglich');localStorage.setItem(key,today)}
}
window.AlltagsbegleiterSync={
  schema:SCHEMA,format:FORMAT,deviceId:deviceId(),collect,snapshot,localBackup,applyPayload,normalizePayload,download,mergeValue,moduleSummary,dataCheck,
  meta(){try{return JSON.parse(localStorage.getItem(META_KEY)||'{}')}catch(e){return{}}},
  backups(){const out=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(BACKUP_PREFIX)){try{out.push({key:k,payload:JSON.parse(localStorage.getItem(k))})}catch(e){}}}return out.sort((a,b)=>b.key.localeCompare(a.key))},
  restoreLocal(key){const raw=localStorage.getItem(key);if(!raw)throw new Error('Sicherung nicht gefunden.');return applyPayload(JSON.parse(raw),'replace')}
};
document.addEventListener('DOMContentLoaded',dailyBackup,{once:true});
})();
