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
    const nn=String(d.n||'').trim().slice(0,60);
    if(nn&&!same(nn,f.name)&&!same(nn,xName())){S.games.forEach(g=>{if(g.st=='friend'&&same(g.at,f.name))g.at=nn});f.name=nn}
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
  async function liveAdd(raw){
    const code=norm(raw),sh=await SH();if(!sh)throw new Error('Le code en direct n’est pas disponible ici.');
    if(S.share&&S.share.code==code)throw new Error('C’est votre propre code 🙂');
    const d=await sh.read(code);if(!d||!d.n||!Array.isArray(d.g))throw new Error('Code incomplet.');
    const r=xImport({n:d.n,g:d.g});r.f.code=code;postRows(r.f,d.g,code);save();watch(code);
    tab='friend';FI=Math.max(0,fGroups().findIndex(x=>x.fam&&x.fam.id==r.f.id));render();
    return '✓ Armoire « Chez les '+r.f.name+' » : '+d.g.length+' jeux. Elle se mettra à jour toute seule.';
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
    const im=document.getElementById('xim');if(im){const orig=im.onclick;im.onclick=async()=>{const v=document.getElementById('xin').value;
      if(isLive(v)){try{ms('Recherche…');const t=await liveAdd(v);ms(t);document.getElementById('xin').value=''}catch(e){ms('⚠️ '+(e.message||'Code illisible.'))}}else orig()}}
  };
})();
