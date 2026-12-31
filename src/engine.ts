const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
export async function translate(q:string,from:string,to:string):Promise<string>{
 for(let n=0;;n++){
  try{
   const r=await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t`,
    {method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'q='+encodeURIComponent(q)});
   if(!r.ok)throw Error(r.status===429?'Google is limiting requests. Wait a few minutes.':'Translation failed ('+r.status+')');
   const j=await r.json();
   return j[0].map((x:any)=>x?.[0]||'').join('');
  }catch(e){if(n>=3)throw e;await sleep(1500*2**n)}
 }
}
