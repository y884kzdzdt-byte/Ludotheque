  /* Compatibilité hors claude.ai : photos réduites, export de fichier. */
  const toURL=b=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(b)});
  const recompress=b=>new Promise((ok,ko)=>{const u=URL.createObjectURL(b),im=new Image();
    im.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,360/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.72))};
    im.onerror=()=>{URL.revokeObjectURL(u);toURL(b).then(ok,ko)};im.src=u});
  const assets={upload:async b=>({url:await recompress(b)})};
  const dl={save:async o=>{const t=typeof o.data=='string'?o.data:JSON.stringify(o.data);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}};

  const hash=s=>{let a=0x811c9dc5,b=0x1000193^s.length;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=Math.imul(b+c+i,2654435761)>>>0}return a.toString(36)+b.toString(36)+s.length.toString(36)};
  /* Code ami en direct : documents shares/{code} (liste de jeux) et shares/{code}/covers/{hash}. */
  const AL='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const norm=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const fmt=c=>norm(c).replace(/^(.{5})(.*)$/,'$1-$2');
  const mkShare=(fs,w,uid)=>{
    const doc=c=>fs.doc('shares/'+norm(c)),cv=(c,h)=>fs.doc('shares/'+norm(c)+'/covers/'+h);
    const unpack=d=>{if(d&&typeof d.gj=='string'){try{d.g=JSON.parse(d.gj)}catch(e){d.g=[]}}if(d&&typeof d.pj=='string'){try{d.p=JSON.parse(d.pj)}catch(e){d.p=null}}return d};
    const api={norm,fmt,hash,write:!!w,
      read:async c=>{const s=await doc(c).get();if(!s.exists)throw new Error('Ce code n’existe pas, ou le partage est arrêté.');return unpack(s.data())},
      watch:(c,cb,err)=>doc(c).onSnapshot(s=>{if(s.exists)cb(unpack(s.data()));else if(err)err(new Error('gone'))},e=>{if(err)err(e)}),
      cover:async(c,h)=>{try{const s=await cv(c,h).get();return s.exists?String(s.data().d||''):''}catch(e){return''}}};
    if(w){
      api.create=async()=>{for(let i=0;i<8;i++){const a=new Uint8Array(10);crypto.getRandomValues(a);const c=[...a].map(x=>AL[x%AL.length]).join('');
        const s=await doc(c).get();if(!s.exists){await doc(c).set(uid?{n:'',gj:'[]',c:[],t:Date.now(),owner:uid}:{n:'',gj:'[]',c:[],t:Date.now()});return c}}throw new Error('Impossible de créer un code, réessaie.')};
      api.publish=async(c,p,covers)=>{const old=await doc(c).get(),oc=old.exists&&Array.isArray(old.data().c)?old.data().c:[],have=new Set(oc),hs=Object.keys(covers||{});
        const ok=[];for(const h of hs){try{if(!have.has(h))await cv(c,h).set({d:covers[h]});ok.push(h)}catch(e){console.warn('cover',h,e)}}
        const o={n:p.n,gj:JSON.stringify(p.g),c:ok,t:Date.now()};if(p.s)o.s=JSON.parse(JSON.stringify(p.s));if(p.p)o.pj=JSON.stringify(p.p);if(uid)o.owner=uid;await doc(c).set(o);
        for(const h of oc){if(!ok.includes(h))await cv(c,h).delete().catch(()=>{})}};
      api.getInvite=async()=>{const s=await fs.doc('config/invite').get();return s.exists?String(s.data().code||''):''};
      api.setInvite=async v=>{await fs.doc('config/invite').set({code:v})};
      api.stop=async c=>{const old=await doc(c).get();if(old.exists){for(const h of (old.data().c||[]))await cv(c,h).delete().catch(()=>{});await doc(c).delete()}};
    }
    return api};

  /* Base de données de l'appli : un document d'état + des couvertures à part (chemins paramétrés). */
  const mkDb=(fs,statePath,covPath)=>{
    const known=new Set(),mem={};
    const getCov=async h=>{if(mem[h])return mem[h];
      try{const s=await fs.doc(covPath+'/'+h).get();if(s.exists){return mem[h]=s.data().d}}catch(e){console.error(e)}return''};
    const seen=()=>{try{(S.games||[]).forEach(g=>{if(typeof g.img=='string'&&g.img.startsWith('data:')){const h=hash(g.img);mem[h]=g.img;known.add(h)}})}catch(e){}};
    const hydrate=async d=>{if(!d||!Array.isArray(d.games))return d;seen();await Promise.all(d.games.map(async g=>{if(typeof g.img=='string'&&g.img.startsWith('cov:')){const h=g.img.slice(4);known.add(h);g.img=await getCov(h)}}));return d};
    const dehydrate=async d=>{const ps=[];(d.games||[]).forEach(g=>{if(typeof g.img=='string'&&g.img.startsWith('data:')){const h=hash(g.img);mem[h]=g.img;if(!known.has(h)){known.add(h);ps.push(fs.doc(covPath+'/'+h).set({d:g.img}).catch(e=>{known.delete(h);throw e}))}g.img='cov:'+h}});await Promise.all(ps);return d};
    /* Fusion jeu par jeu : un enregistrement ne remplace plus l'armoire d'un autre appareil. */
    const isObj=v=>v&&typeof v=='object'&&!Array.isArray(v);
    const uniqBy=(a,b,k)=>{const m=new Map();[...a,...b].forEach(x=>{const key=k(x);if(!m.has(key))m.set(key,x)});return[...m.values()]};
    const mergeGame=(o,r)=>{const out={...r,...o};Object.keys(out).forEach(k=>{if(isObj(o[k])&&isObj(r[k]))out[k]={...r[k],...o[k]}});out.plays=uniqBy(o.plays||[],r.plays||[],p=>p&&p.i?'i'+p.i:JSON.stringify(p));if(o.ext||r.ext)out.ext=uniqBy(o.ext||[],r.ext||[],e=>e&&(e.id||e.name));return out};
    /* Suppressions : liste « supprimés » (g jeux, pl joueurs, p parties, e extensions). Valeur > 0 = supprimé le ..., < 0 = réapparu le ... ; la plus récente gagne. */
    const dk=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return 'h'+(h>>>0).toString(36)};
    const pk=p=>p&&p.i?'i'+p.i:dk(JSON.stringify(p));
    const mdel=(a,b)=>{const o={};['g','pl','p','e'].forEach(t=>{const x=(a&&a[t])||{},y=(b&&b[t])||{},m={};new Set([...Object.keys(x),...Object.keys(y)]).forEach(k=>{const u=x[k]||0,v=y[k]||0;m[k]=Math.abs(u)>=Math.abs(v)?u:v});o[t]=m});return o};
    const applyDel=out=>{const D=out.del;if(!D)return out;const dead=(t,k)=>((D[t]||{})[k]||0)>0;
      out.games=(out.games||[]).filter(g=>!dead('g',g.id)).map(g=>{if(Array.isArray(g.plays))g.plays=g.plays.filter(p=>!dead('p',g.id+'/'+pk(p)));if(Array.isArray(g.ext))g.ext=g.ext.filter(e=>!dead('e',g.id+'/'+(e.id||e.name)));return g});
      if(Array.isArray(out.players))out.players=out.players.filter(n=>!dead('pl',n));
      ['pi','bd'].forEach(f=>{if(out[f]&&typeof out[f]=='object')Object.keys(out[f]).forEach(n=>{if(dead('pl',n))delete out[f][n]})});return out};
    const mergeState=(o,r)=>{const out={...r,...o};for(const k of Object.keys(r)){if(!(k in o))continue;const a=o[k],b=r[k];
      if(k=='games'){const m=new Map((b||[]).map(g=>[g.id,g])),ids=new Set((a||[]).map(g=>g.id));out.games=(a||[]).map(g=>m.has(g.id)?mergeGame(g,m.get(g.id)):g);(b||[]).forEach(g=>{if(!ids.has(g.id))out.games.push(g)})}
      else if(Array.isArray(a)&&Array.isArray(b))out[k]=uniqBy(a,b,x=>isObj(x)&&x.id!=null?'i'+x.id:JSON.stringify(x));
      else if(k=='del')out.del=mdel(a,b);
      else if(isObj(a)&&isObj(b))out[k]={...b,...a}}
      applyDel(out);delete out.rv;return out};
    window.__mergeState=mergeState;window.__dk=pk;
    let lastRv=null,myRv=-1;
    return{doc:p=>{const r=fs.doc(statePath);return{
      seen:rv=>{lastRv=rv||0},
      set:async o=>{await dehydrate(o);let merged=null;
        await fs.runTransaction(async tx=>{const s=await tx.get(r),rd=s.exists?s.data():null;merged=null;let out;
          if(rd){const rr=rd.rv||0;if(lastRv===null||rr!==lastRv){out=mergeState(o,rd);merged=out}else out=o;out={...out,rv:rr+1}}else out={...o,rv:1};
          tx.set(r,out);myRv=out.rv});
        lastRv=myRv;if(merged){const m=await hydrate(JSON.parse(JSON.stringify(merged)));return{merged:m}}},
      onSnapshot:(cb,err)=>r.onSnapshot(async s=>{if(!s.exists){cb({exists:false,data:()=>null});return}const d=await hydrate(JSON.parse(JSON.stringify(s.data())));if(d.rv&&d.rv===myRv)return;cb({exists:true,data:()=>d})},err||(()=>{}))}}}};

  const normInv=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');

/* Bibliothécaire : indisponible hors claude.ai, on grise ses boutons jusqu'à la V4.0. */
(function(){const IDS=['bulk','xl','tsg','lbg','srq','lib','chq','ai'];let T=0;
 const grey=()=>{T=0;IDS.forEach(id=>{const b=document.getElementById(id);if(!b||b.dataset.gr)return;b.dataset.gr='1';b.disabled=true;b.style.opacity='.45';b.title='Le bibliothécaire revient bientôt (V4.0).';const sm=document.createElement('small');sm.textContent=' · bientôt';sm.style.cssText='font-weight:400;opacity:.85';b.appendChild(sm)})};
 const go=()=>{if(!T)T=requestAnimationFrame(grey)};
 const start=()=>{try{new MutationObserver(go).observe(document.body,{childList:true,subtree:true});go()}catch(e){}};
 if(document.body)start();else addEventListener('DOMContentLoaded',start)})();
