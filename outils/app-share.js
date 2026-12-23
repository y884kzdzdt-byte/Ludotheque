/* Code ami en direct : ajouté à l'appli au moment de la fabrication (versions GitHub). */
(function(){
  const SH=()=>claude.use('share').catch(()=>null);
  let CAN=false;
  SH().then(s=>{CAN=!!(s&&s.write)});
  const norm=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const fmt=c=>norm(c).replace(/^(.{5})(.*)$/,'$1-$2');
  const isLive=t=>/^[A-HJKMNP-Z2-9]{10}$/.test(norm(t));
  const ms=t=>{const e=document.getElementById('xms');if(e)e.textContent=t};
  const ownRows=()=>S.games.filter(x=>x.st=='own').map(x=>[x.name,x.min,x.max,x.dur,x.tags||[],x.series||'',+x.age||0,(typeof x.img=='string'&&x.img.startsWith('data:'))?'':'']);
  /* ---------- publication (version à deux) ---------- */
  let SIG='',PT=0,PUB=0;
  async function doPub(force){
    if(!CAN||!S.share||!S.share.code||PUB)return;
    const sh=await SH();if(!sh||!sh.write)return;
    const n=xName();if(!n)return;
    const covers={},rows=S.games.filter(x=>x.st=='own').map(x=>{let h='';if(typeof x.img=='string'&&x.img.startsWith('data:')){h=sh.hash(x.img);covers[h]=x.img}return[x.name,x.min,x.max,x.dur,x.tags||[],x.series||'',+x.age||0,h]});
    const sig=JSON.stringify([n,rows]);if(!force&&sig==SIG)return;
    PUB=1;try{await sh.publish(S.share.code,{n,g:rows},covers);SIG=sig}catch(e){console.error(e)}finally{PUB=0}
  }
  const pubSoon=()=>{if(!CAN||!S.share||!S.share.code)return;clearTimeout(PT);PT=setTimeout(()=>doPub(false),2500)};
  const _save=save;
  save=async function(){const r=await _save.apply(this,arguments);pubSoon();return r};
  /* ---------- réception ---------- */
  const W=new Map(),Q=[];let QB=0;
  const same=(a,b)=>String(a||'').trim().toLowerCase()==String(b||'').trim().toLowerCase();
  async function drain(code){
    if(QB)return;QB=1;
    try{const sh=await SH();let n=0;
      while(Q.length){const {gid,h,c}=Q.shift();const g=S.games.find(x=>x.id==gid);if(!g||g.imgH==h)continue;
        const d=await sh.cover(c,h);if(/^data:image\/(jpeg|png|webp);base64,/.test(d)&&d.length<250000){g.img=d;g.imgH=h;n++;if(n%6==0){save();render()}}}
      if(n){save();render()}
    }catch(e){console.error(e)}finally{QB=0}
  }
  function postRows(f,rows,code){
    rows.forEach(r=>{if(!Array.isArray(r)||!r[0])return;const g=S.games.find(x=>x.st=='friend'&&same(x.at,f.name)&&same(x.name,r[0]));if(!g)return;
      const a=Math.max(0,Math.min(18,+r[6]||0));if(a)g.age=a;
      const h=String(r[7]||'').slice(0,40);if(h&&/^[a-z0-9]+$/.test(h)&&g.imgH!=h)Q.push({gid:g.id,h,c:code})});
    drain(code);
  }
  function applyLive(code,d){
    const f=(S.fams||[]).find(x=>x.code==code);if(!f||!d||!Array.isArray(d.g))return;
    try{xImport({n:f.name,g:d.g})}catch(e){return}
    f.code=code;postRows(f,d.g,code);save();render();
  }
  async function watch(code){
    if(W.has(code))return;W.set(code,0);
    try{const sh=await SH();if(!sh){W.delete(code);return}
      W.set(code,sh.watch(code,d=>applyLive(code,d),e=>{console.error(e)}))}catch(e){W.delete(code)}
  }
  const liveStart=()=>{try{(S.fams||[]).forEach(f=>{if(f.code)watch(f.code)})}catch(e){}};
  setTimeout(liveStart,2500);setInterval(liveStart,20000);
  /* Choix de la famille de destination : rattacher à une famille existante ou en créer une nouvelle. */
  function askFam(d,nGames){
    return new Promise(res=>{
      const fams=(S.fams||[]).filter(f=>!same(f.name,xName())),nm=String(d.n||'').trim(),match=fams.find(f=>same(f.name,nm));
      const taken=v=>same(v,xName())||(S.fams||[]).some(f=>same(f.name,v));
      const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:99990;background:#000b;display:flex;align-items:center;justify-content:center;padding:18px';
      const rows=fams.map((f,i)=>`<div class="xar" style="display:flex;gap:12px;align-items:center;padding:12px;border:1px solid #6a4e32;border-radius:10px;margin:6px 0;cursor:pointer"><input type="radio" name="xaf" value="${esc(f.id)}" ${match&&match.id==f.id?'checked':''} style="width:20px;height:20px;flex:none;margin:0"><span style="flex:1;text-align:left;font-size:15px">Chez les <b>${esc(f.name)}</b></span></div>`).join('');
      o.innerHTML=`<div style="background:#2c1b12;color:#f0e4cc;border:1.5px solid #d4aa4f;border-radius:16px;padding:18px;max-width:360px;width:100%;max-height:88vh;overflow:auto;font-family:Georgia,serif"><h3 style="margin:0 0 6px;color:#d4aa4f">📬 Une armoire arrive !</h3><div style="font-size:14px;opacity:.9;margin-bottom:10px">Envoyée sous le nom <b>« ${esc(nm)} »</b> (${nGames} jeux). Où la ranger ?</div>${rows}<div class="xar" style="display:flex;gap:12px;align-items:flex-start;padding:12px;border:1px solid #6a4e32;border-radius:10px;margin:6px 0;cursor:pointer"><input type="radio" name="xaf" value="_new" ${match?'':'checked'} style="width:20px;height:20px;flex:none;margin:2px 0 0"><span style="flex:1;text-align:left;font-size:15px">➕ <b>Nouvelle famille</b><br><input id="xanm" value="${esc(taken(nm)?'':nm)}" placeholder="Nom (ex. Martin Lyon)" style="width:100%;box-sizing:border-box;margin-top:6px;padding:8px;border-radius:8px;border:1px solid #8a6d2f;background:#1a0f08;color:#f0e4cc;font-size:15px;display:block"></span></div><div id="xaer" style="color:#ffb4a8;font-size:13px;min-height:18px;margin-top:4px"></div><div style="display:flex;gap:8px;margin-top:8px"><button id="xano" style="flex:1;padding:12px;border:1px solid #8a6d2f;border-radius:10px;background:none;color:#f0e4cc;font-size:15px">Annuler</button><button id="xaok" style="flex:1;padding:12px;border:0;border-radius:10px;background:#d4aa4f;color:#2a1a0c;font-size:15px;font-weight:700">Valider</button></div></div>`;
      document.body.appendChild(o);
      const er=o.querySelector('#xaer'),inp=o.querySelector('#xanm');
      o.querySelectorAll('.xar').forEach(d=>d.onclick=e=>{const r=d.querySelector('input[type=radio]');if(r)r.checked=true});
      inp.onfocus=()=>{const r=o.querySelector('input[value=_new]');if(r)r.checked=true};
      o.querySelector('#xano').onclick=()=>{o.remove();res(null)};
      o.querySelector('#xaok').onclick=()=>{const v=(o.querySelector('input[name=xaf]:checked')||{}).value;
        if(!v){er.textContent='Choisis une famille ou « Nouvelle famille ».';return}
        if(v=='_new'){const n=inp.value.trim().slice(0,60);if(!n){er.textContent='Donne un nom à cette famille.';return}
          if(taken(n)){er.textContent='Ce nom existe déjà : ajoute un détail, par exemple « '+n+' Lyon ».';return}
          o.remove();res({name:n})}
        else{o.remove();res({fam:fams.find(f=>f.id==v)})}};
    })}
  async function placeIn(d,code){
    const ch=await askFam(d,d.g.length);if(!ch)return null;
    const r=xImport({n:ch.fam?ch.fam.name:ch.name,g:d.g});
    if(code){r.f.code=code;postRows(r.f,d.g,code)}
    return r}
  async function liveAdd(raw){
    const code=norm(raw),sh=await SH();if(!sh)throw new Error('Le code en direct n’est pas disponible ici.');
    if(S.share&&S.share.code==code)throw new Error('C’est votre propre code 🙂');
    const d=await sh.read(code);if(!d||!d.n||!Array.isArray(d.g))throw new Error('Code incomplet.');
    const known=(S.fams||[]).find(f=>f.code==code);
    let r;if(known){r=xImport({n:known.name,g:d.g});postRows(r.f,d.g,code)}else{r=await placeIn(d,code);if(!r)return 'Import annulé.'}
    save();watch(code);
    tab='friend';FI=Math.max(0,fGroups().findIndex(x=>x.fam&&x.fam.id==r.f.id));render();
    return '✓ Armoire « Chez les '+r.f.name+' » : '+d.g.length+' jeux. Elle se mettra à jour toute seule.';
  }
  async function textAdd(v){
    const d=await xRead(v);const f0=(S.fams||[]).find(f=>same(f.name,d.n));
    let r;if(f0&&!f0.code){r=xImport(d)}else{r=await placeIn(d,null);if(!r)return 'Import annulé.'}
    save();tab='friend';FI=Math.max(0,fGroups().findIndex(x=>x.fam&&x.fam.id==r.f.id));render();
    return '✓ Armoire « Chez les '+r.f.name+' » : '+r.a+' ajouté'+(r.a>1?'s':'')+', '+r.up+' mis à jour'+(r.rm?', '+r.rm+' retiré'+(r.rm>1?'s':''):'')+'.';
  }
  /* ---------- écran « Échange avec les amis » ---------- */
  const _xH=xHTML;
  xHTML=function(){
    let h=_xH();
    const sc=S.share&&S.share.code;
    const live=CAN?`<div class="box" style="margin:12px 0 4px"><h3 style="margin-top:0">🔗 Code ami en direct</h3><div class="m">Un code court à donner à tes amis : leur appli reçoit tes jeux (titre, joueurs, durée, âge, couverture) et se met à jour toute seule. Ni notes, ni parties, ni anniversaires.</div>`+
      (sc?`<div id="xlcode" style="font:700 26px Georgia,serif;letter-spacing:3px;text-align:center;margin:10px 0;color:var(--gold,#d4aa4f)">${esc(fmt(sc))}</div><div class="row"><button class="btn s" id="xlcp">Copier</button><button class="btn s" id="xlsh">Envoyer…</button></div><button class="btn s" id="xlst" style="width:100%;margin-top:6px">Arrêter le partage</button>`
        :`<button class="btn" id="xlc" style="width:100%;margin-top:8px">🔗 Créer mon code ami</button>`)+`</div>`:'';
    h=h.replace('<button class="btn" id="xmk"',live+'<button class="btn" id="xmk"');
    h=h.replace('placeholder="Colle ici le code reçu"','placeholder="Code ami (ex. AB3KP-7XQ2M) ou long code reçu"');
    h+=acctHTML();
    return h;
  };
  const acctHTML=()=>{
    if(window.ludoAcct){const A=ludoAcct;
      return `<div class="box" style="margin:12px 0 4px"><h3 style="margin-top:0">👤 Compte</h3>`+(A.guest?
        `<div class="m">Tu utilises l’appli <b>sans compte</b> : tes jeux restent dans ce navigateur. Avec un compte, ils sont sauvegardés en ligne et tu les retrouves sur tous tes appareils.<br><br><b>Si le compte contient déjà des jeux</b>, ils remplaceront ceux de ce navigateur : pense à exporter d’abord (💾 Données).</div><button class="btn" id="acin" style="width:100%;margin-top:8px">Me connecter / Créer un compte</button>`
        :`<div class="m">Connecté : <b>${esc(A.email||'')}</b><br>Tes jeux sont sauvegardés en ligne.</div><button class="btn s" id="acout" style="width:100%;margin-top:8px">Me déconnecter</button>`)+`</div>`}
    if(CAN)return `<div class="box" style="margin:12px 0 4px"><h3 style="margin-top:0">🔑 Code d’invitation des amis</h3><div class="m">Les amis le tapent pour créer un compte dans la version famille. Écris-le comme tu veux : majuscules, accents et espaces sont ignorés.</div><input id="invc" placeholder="Code d’invitation" autocomplete="off" style="width:100%;box-sizing:border-box;margin-top:8px"><button class="btn s" id="invcp" style="width:100%;margin-top:8px">Copier le code</button><button class="btn s" id="invs" style="width:100%;margin-top:8px">Enregistrer le code</button><div class="m" id="invm"></div></div>`;
    return ''};
  const _xB=xBind;
  xBind=function(){
    _xB();
    const rr=()=>{WO.x=1;woodSheet()};
    const c=document.getElementById('xlc');if(c)c.onclick=async()=>{c.disabled=true;try{const sh=await SH();if(!xName()){ms('⚠️ Indique d’abord votre nom de famille.');c.disabled=false;return}
      const code=await sh.create();S.share={code,on:1};await save();await doPub(true);rr()}catch(e){ms('⚠️ '+(e.message||'Échec.'));c.disabled=false}};
    const cp=document.getElementById('xlcp');if(cp)cp.onclick=async()=>{try{await navigator.clipboard.writeText(fmt(S.share.code));ms('✓ Code copié.')}catch(e){ms('Note le code affiché.')}};
    const shb=document.getElementById('xlsh');if(shb)shb.onclick=async()=>{const t='Voici notre ludothèque ! Dans l’app Ludothèque (https://y884kzdzdt-byte.github.io/Ludotheque/) : Réglages de l’armoire → Données → Échange avec les amis → colle ce code ami : '+fmt(S.share.code);
      try{if(navigator.share)await navigator.share({text:t});else{await navigator.clipboard.writeText(t);ms('✓ Message copié, colle-le dans un SMS ou WhatsApp.')}}catch(e){}};
    const st=document.getElementById('xlst');if(st)st.onclick=async()=>{if(st.dataset.ok!='1'){st.dataset.ok='1';st.textContent='Sûr ? Appuie à nouveau pour arrêter';return}
      try{const sh=await SH();await sh.stop(S.share.code);delete S.share;SIG='';await save();rr()}catch(e){ms('⚠️ '+(e.message||'Échec.'))}};
    const ai=document.getElementById('acin');if(ai)ai.onclick=()=>ludoAcct.login();
    const ao=document.getElementById('acout');if(ao)ao.onclick=()=>{if(ao.dataset.ok!='1'){ao.dataset.ok='1';ao.textContent='Sûr ? Appuie à nouveau pour te déconnecter';return}ludoAcct.logout()};
    const iv=document.getElementById('invs');if(iv){const m2=document.getElementById('invm'),ic=document.getElementById('invc');
      SH().then(sh=>sh&&sh.getInvite().then(v=>{if(v){ic.value=v;m2.textContent='Code actuel affiché ci-dessus. Tu peux le copier ou le remplacer.'}}).catch(()=>{}));
      const cb=document.getElementById('invcp');if(cb)cb.onclick=async()=>{try{await navigator.clipboard.writeText(ic.value);m2.textContent='✓ Code copié.'}catch(e){ic.select();m2.textContent='Sélectionne le texte et copie-le.'}};
      iv.onclick=async()=>{const v=String(ic.value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
        if(v.length<8){m2.textContent='⚠️ Code trop court (8 caractères minimum).';return}
        try{const sh=await SH();await sh.setInvite(v);ic.value=v;m2.textContent='✓ Code enregistré.'}catch(e){m2.textContent='⚠️ '+(e.message||'Échec.')}}}
    const im=document.getElementById('xim');if(im){im.onclick=async()=>{const v=document.getElementById('xin').value;
      try{ms('Recherche…');const t=isLive(v)?await liveAdd(v):await textAdd(v);ms(t);document.getElementById('xin').value=''}catch(e){ms('⚠️ '+(e.message||'Code illisible.'))}}}
  };
})();
