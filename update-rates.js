#!/usr/bin/env node
/* Daily rate updater. No dependencies (Node 20). PDFs need pdftotext (poppler-utils).
   Run:  node update-rates.js           (live)
         FIXTURES=fixtures.json node update-rates.js   (test with saved pages: {"url":"file.txt"})
   Exit code 1 only when NEW items need your attention (so GitHub emails you once, not daily). */
const fs=require('fs'), cp=require('child_process'), os=require('os'), path=require('path');
const R=JSON.parse(fs.readFileSync('rates.json','utf8'));
const S=JSON.parse(fs.readFileSync('sources.json','utf8'));
const ST=fs.existsSync('state.json')?JSON.parse(fs.readFileSync('state.json','utf8')):{candidates:{},attention:[]};
ST.candidates=ST.candidates||{}; ST.attention=ST.attention||[];
const TODAY=process.env.TODAY||new Date().toISOString().slice(0,10);
const set=S.settings, fixtures=process.env.FIXTURES?JSON.parse(fs.readFileSync(process.env.FIXTURES,'utf8')):null;
const dayDiff=(a,b)=>Math.round((new Date(b)-new Date(a))/864e5);
const cache=new Map(), log=[];

async function getText(url,type){
  if(cache.has(url)) return cache.get(url);
  let text;
  if(fixtures){ if(!fixtures[url]) throw new Error('no fixture'); text=fs.readFileSync(fixtures[url],'utf8'); }
  else {
    const res=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 (compatible; BiniyogJatraBot/1.0)'},signal:AbortSignal.timeout(45000)});
    if(!res.ok) throw new Error('HTTP '+res.status);
    if(type==='pdf'){
      const f=path.join(os.tmpdir(),'bj-'+Date.now()+'.pdf'); fs.writeFileSync(f,Buffer.from(await res.arrayBuffer()));
      text=cp.execFileSync('pdftotext',['-layout',f,'-'],{maxBuffer:50e6}).toString(); fs.unlinkSync(f);
    } else text=(await res.text()).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&');
  }
  text=text.replace(/\s+/g,' ');
  cache.set(url,text); return text;
}
function extract(text,rule){
  let anchor=rule.anchor,flags='';
  const m=/^\(\?i\)/.exec(anchor); if(m){flags='i';anchor=anchor.slice(4);}
  const a=new RegExp(anchor,flags).exec(text); if(!a) throw new Error('anchor not found');
  const after=text.slice(a.index+a[0].length,a.index+a[0].length+(rule.window||200));
  const p=new RegExp(rule.pattern).exec(after); if(!p) throw new Error('number not found after anchor');
  const v=parseFloat(p[1]); if(!isFinite(v)) throw new Error('not a number');
  if(v<rule.min||v>rule.max) throw new Error(`value ${v} outside sanity range ${rule.min}-${rule.max}`);
  return v;
}
function findTarget(rule){
  if(rule.target==='inflation') return {get:()=>R.inflation.value,put:v=>{R.inflation.value=v;R.inflation.checked=TODAY;R.inflation.status='ok';},obj:R.inflation,label:'inflation',jump:set.inflationMaxJump};
  const prod=R.products[rule.product]; const p=prod&&prod.providers.find(x=>x.id===rule.provider);
  const tn=p&&p.tenors.find(x=>x.months===rule.months); if(!tn) throw new Error('target not in rates.json');
  const b=rule.band||0;
  return {get:()=>tn.rates[b],put:v=>{tn.rates[b]=v;},obj:p,label:`${p.name} ${rule.months}m`,jump:set.maxJumpPoints};
}
const flag=(obj,en,bn)=>{obj.status='needs-check';obj.reason={en,bn};};

(async()=>{
  const touched=new Set(), failed=new Map(), attention=new Set();
  for(const rule of S.rules){
    let tg; try{tg=findTarget(rule);}catch(e){log.push(`SKIP ${rule.key}: ${e.message}`);continue;}
    try{
      const text=await getText(rule.url,rule.type);
      const v=extract(text,rule), old=tg.get(), second=rule.second&&ST.lastValues?.[rule.second];
      const normal=Math.abs(v-old)<=tg.jump && v>=set.normalMin && v<=set.normalMax;
      const c=ST.candidates[rule.key];
      if(normal){
        delete ST.candidates[rule.key]; if(v!==old) log.push(`UPDATE ${rule.key}: ${old} -> ${v}`);
        tg.put(v); touched.add(tg.obj); if(tg.obj.status==='needs-check'&&tg.obj.reason&&tg.obj.reason.held) {}
      } else {
        // abnormal jump: do NOT publish until normal again, or the same new value stays 7 days
        let n=1;
        if(c&&c.value===v&&dayDiff(c.lastSeen,TODAY)<=1) n=c.lastSeen===TODAY?c.days:c.days+1;
        ST.candidates[rule.key]={value:v,days:n,firstSeen:c&&c.value===v?c.firstSeen:TODAY,lastSeen:TODAY};
        const secondOk=!rule.second||(second!==undefined&&Math.abs(second-v)<=tg.jump);
        if(n>=set.stableDays&&secondOk){ log.push(`ACCEPT ${rule.key}: ${old} -> ${v} after ${n} stable days`); delete ST.candidates[rule.key]; tg.put(v); touched.add(tg.obj); }
        else { log.push(`HOLD ${rule.key}: new ${v} vs live ${old} (${n}/${set.stableDays} days)`);
          failed.set(tg.obj,[`${tg.label}: unusual change, keeping the old figure until it settles`,`${tg.label}: অস্বাভাবিক পরিবর্তন, স্থিতিশীল না হওয়া পর্যন্ত আগের তথ্য রাখা হয়েছে`]);
          attention.add(rule.key+':held'); }
      }
      (ST.lastValues=ST.lastValues||{})[rule.key]=v;
    }catch(e){
      log.push(`FAIL ${rule.key}: ${e.message}`);
      failed.set(tg.obj,[`${tg.label}: could not read the source page today (${e.message}). Showing the last known figure.`,`${tg.label}: আজ সূত্র পাতা পড়া যায়নি। সর্বশেষ জানা তথ্য দেখানো হচ্ছে।`]);
      attention.add(rule.key+':failed');
    }
  }
  for(const o of touched){ o.checked=TODAY; if(!failed.has(o)&&o.status==='needs-check'&&o.autoFlag){o.status='ok';delete o.reason;delete o.autoFlag;} }
  for(const [o,[en,bn]] of failed){ if(o.status!=='needs-check'||o.autoFlag){ flag(o,en,bn); o.autoFlag=true; } }
  // clear auto flags on providers that now read fine
  for(const o of touched) if(!failed.has(o)&&o.autoFlag){o.status='ok';delete o.reason;delete o.autoFlag;}
  R.generated=TODAY;
  const now=[...attention].sort(), fresh=now.filter(x=>!ST.attention.includes(x));
  ST.attention=now;
  fs.writeFileSync('rates.json',JSON.stringify(R,null,1)+'\n');
  fs.writeFileSync('state.json',JSON.stringify(ST,null,1)+'\n');
  console.log(log.join('\n')||'No changes.');
  if(fresh.length){ console.error('NEW items need attention: '+fresh.join(', ')); process.exit(1); }
})();
