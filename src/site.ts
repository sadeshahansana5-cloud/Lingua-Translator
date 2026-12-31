// Runs inside translatesubtitles.co (same steps as sources.py). Must stay self-contained.
export function drive(f:{name:string;data:string;lang:string}){
 const w=window as any,L=w.Lingua;if(w.__on)return;w.__on=1;
 let blob:Blob|null=null,want=false,sent=false,step=0,at=0,seen=false;
 const make=URL.createObjectURL.bind(URL);
 URL.createObjectURL=(b:any)=>{if(want&&b instanceof Blob){blob=b;give(b)}return make(b)};
 function give(b:Blob){if(sent)return;sent=true;const r=new FileReader();r.onload=()=>L.done(String(r.result).split(',')[1]||'');r.readAsDataURL(b)}
 w.__grab=(u:string)=>{if(!blob)fetch(u).then(r=>r.blob()).then(give).catch(()=>L.fail('Download failed'))};
 const button=(t:string)=>Array.from(document.querySelectorAll<HTMLElement>('button,a,span,div,input')).filter(e=>((e as HTMLInputElement).value||e.textContent||'').includes(t)&&e.getClientRects().length).pop();
 setInterval(()=>{
  document.querySelector<HTMLElement>('.popup-vip.notranslate a.close')?.click();
  const combo=document.querySelector<HTMLSelectElement>('.goog-te-combo');
  const input=document.querySelector<HTMLInputElement>('input[type=file]');
  if(step===0){
   if(combo&&Array.from(combo.options).some(o=>o.value===f.lang)){combo.value=f.lang;combo.dispatchEvent(new Event('change',{bubbles:true}));L.stage(2);step=1;at=Date.now()}
   else if(!combo&&input&&document.readyState==='complete'&&L.claim()){
    const d=new DataTransfer();d.items.add(new File([Uint8Array.from(atob(f.data),c=>c.charCodeAt(0))],f.name));
    input.files=d.files;input.dispatchEvent(new Event('change',{bubbles:true}));L.stage(1)}
  }else if(step===1&&Date.now()-at>2000){const b=button('1. Translate');if(b){b.click();L.stage(3);step=2;at=Date.now()}}
  else if(step===2){
   const l=document.querySelector('#loader'),hidden=!!l&&getComputedStyle(l).display==='none';
   if(!hidden)seen=true;
   if(hidden&&(seen||Date.now()-at>8000)){const b=button('2. Download');if(b){L.stage(4);want=true;step=3;b.click()}}
  }
 },1000);
}
