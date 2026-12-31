import {useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {registerPlugin} from '@capacitor/core';
import UA from 'react-useanimations';
import home from 'react-useanimations/lib/home';
import archive from 'react-useanimations/lib/archive';
import bookmark from 'react-useanimations/lib/bookmark';
import settings from 'react-useanimations/lib/settings';
import copy from 'react-useanimations/lib/copy';
import trash from 'react-useanimations/lib/trash2';
import loading from 'react-useanimations/lib/loading2';
import './style.css';
import {translate} from './engine';
import {drive} from './site';

const Saver=registerPlugin<{save(o:{name:string;data:string}):Promise<{name:string}>}>('Saver');
const Site=registerPlugin<any>('Site');
const STAGES=['Opening website','Uploading file','Selecting language','Translating','Downloading result'];
const L:[string,string][]=[['auto','Auto detect'],['si','Sinhala'],['en','English'],['ta','Tamil'],['hi','Hindi'],['ja','Japanese'],['ko','Korean'],['zh-CN','Chinese'],['fr','French'],['de','German'],['es','Spanish'],['ar','Arabic']];
type Item={id:number;src:string;out:string;fav:boolean};
function useStore<T>(k:string,d:T){const[v,set]=useState<T>(()=>{try{return JSON.parse(localStorage.getItem(k)!)??d}catch{return d}});
 useEffect(()=>localStorage.setItem(k,JSON.stringify(v)),[k,v]);return[v,set] as const}
const Pick=({v,set,auto}:{v:string;set:(s:string)=>void;auto?:boolean})=>
 <select className="glass" aria-label="Language" value={v} onChange={e=>set(e.target.value)}>{L.filter(l=>auto||l[0]!=='auto').map(([c,n])=><option key={c} value={c}>{n}</option>)}</select>;
const Ico=({a,label,on}:{a:any;label:string;on:()=>void})=>
 <button className="glass ico" aria-label={label} onClick={on}><UA animation={a} size={26}/></button>;

function App(){
 const[tab,setTab]=useState('home');
 const[from,setFrom]=useStore('from','auto'),[to,setTo]=useStore('to','si');
 const[items,setItems]=useStore<Item[]>('items',[]);
 const[text,setText]=useState(''),[out,setOut]=useState(''),[busy,setBusy]=useState(false),[msg,setMsg]=useState('');
 const[job,setJob]=useState<{name:string;n:number;out?:string}|null>(null);
 useEffect(()=>{const l=Site.addListener?.('stage',(e:{n:number})=>setJob(j=>j&&{...j,n:e.n}));return()=>{l?.remove?.()}},[]);
 const toast=(m:string)=>{setMsg(m);setTimeout(()=>setMsg(''),3500)};
 async function go(){
  setBusy(true);setOut('');
  try{
   const t=await translate(text,from,to);setOut(t);
   setItems([{id:Date.now(),src:text,out:t,fav:false},...items].slice(0,200));
  }catch(e:any){toast(e.message)}
  setBusy(false);
 }
 const cp=(s:string)=>navigator.clipboard.writeText(s).then(()=>toast('Copied'));
 async function file(f?:File){
  if(!f)return;
  const dot=f.name.lastIndexOf('.'),ext=f.name.slice(dot+1).toLowerCase(),name=f.name.slice(0,dot)+'_'+to+'.'+ext;
  if(!['srt','vtt','ass','sub','sbv','stl'].includes(ext))return toast('Choose a subtitle file');
  if(f.size>8e6)return toast('File must be under 8 MB');
  setJob({name,n:0});
  const data=await new Promise<string>(ok=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.readAsDataURL(f)});
  try{
   const script=`(${drive.toString()})(${JSON.stringify({name:f.name,data,lang:to})})`;
   const res=await Site.start({script});
   setJob({name,n:4,out:res.data});
  }catch(e:any){toast(e.message);if(e.message!=='Cancelled')setJob(null)}
 }
 const save=()=>Saver.save({name:job!.name,data:job!.out!}).then(r=>toast('Saved: '+r.name)).catch((e:any)=>toast(e.message));
 const pct=job?job.out?100:(job.n+1)*18:0;
 const list=(a:Item[])=>a.length?a.map(i=><div className="glass card" key={i.id}><small>{i.src}</small><p>{i.out}</p><div className="row">
  <Ico a={copy} label="Copy" on={()=>cp(i.out)}/>
  <button className="glass" onClick={()=>setItems(items.map(x=>x.id===i.id?{...x,fav:!x.fav}:x))}>{i.fav?'Remove favorite':'Save favorite'}</button>
  <Ico a={trash} label="Delete" on={()=>setItems(items.filter(x=>x.id!==i.id))}/></div></div>):<p>Nothing here yet. Translate something first.</p>;
 return <main>
  <h1>LINGUA</h1>
  {tab==='home'&&<>
   <div className={'orb'+(busy?' busy':'')}/>
   <div className="row"><Pick v={from} set={setFrom} auto/>
    <button className="glass" aria-label="Swap languages" disabled={from==='auto'} onClick={()=>{setFrom(to);setTo(from);setText(out||text);setOut('')}}>⇄</button>
    <Pick v={to} set={setTo}/></div>
   <div className="glass card"><textarea aria-label="Text" maxLength={5000} value={text} onChange={e=>setText(e.target.value)} placeholder="Type to translate"/>
    <div className="row"><small>{text.length}/5000</small><button className="glass" onClick={()=>{setText('');setOut('')}}>Clear</button></div></div>
   <button className="glass primary" disabled={busy||!text.trim()} onClick={go}>{busy?<UA animation={loading} size={28}/>:'Translate'}</button>
   {out&&<div className="glass card"><p>{out}</p><Ico a={copy} label="Copy" on={()=>cp(out)}/></div>}
  </>}
  {tab==='sub'&&<>
   <div className="ring" style={{'--p':pct} as any}><div className={'orb'+(job&&!job.out?' busy':'')}/></div>
   <div className="glass card">
    {!job?<><h2>Translate a subtitle file</h2><Pick v={to} set={setTo}/>
      <label className="glass primary drop">Choose subtitle file<input type="file" hidden accept=".srt,.vtt,.ass,.sub,.sbv,.stl" onChange={e=>{file(e.target.files?.[0]);e.target.value=''}}/></label></>
    :<><h2 aria-live="polite">{job.out?'Ready':STAGES[job.n]}</h2><p>{job.name}</p>
      {job.out?<><button className="glass primary" onClick={save}>Save file</button><button className="glass" onClick={()=>setJob(null)}>Translate another</button></>
      :<button className="glass" onClick={()=>{Site.cancel();setJob(null)}}>Cancel</button>}</>}
   </div></>}
  {tab==='his'&&list(items)}
  {tab==='fav'&&list(items.filter(i=>i.fav))}
  {tab==='set'&&<div className="glass card"><h2>Settings</h2><button className="glass" onClick={()=>confirm('Delete all history?')&&setItems([])}>Clear history</button></div>}
  {msg&&<div className="glass toast" role="status">{msg}</div>}
  <nav className="glass">{([['home',home,'Home'],['sub',archive,'Subtitle'],['his',copy,'History'],['fav',bookmark,'Favorites'],['set',settings,'Settings']] as const).map(([id,a,n])=>
   <button key={id} className={tab===id?'on':''} onClick={()=>setTab(id)}><UA animation={a} size={26}/><span>{n}</span></button>)}</nav>
 </main>
}
createRoot(document.getElementById('root')!).render(<App/>);
