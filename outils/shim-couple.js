(function(){
  /* Version couple : connexion Firebase + synchro Firestore (document couple/state). */
  /*COMMON*/
  const CFG=/*CONFIG*/{};
  const hash=s=>{let a=0x811c9dc5,b=0x1000193^s.length;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=Math.imul(b+c+i,2654435761)>>>0}return a.toString(36)+b.toString(36)+s.length.toString(36)};
  const css='#lgn{position:fixed;inset:0;z-index:99999;background:#173528;display:none;align-items:center;justify-content:center;padding:20px;font-family:Georgia,serif;color:#f3e6c4}#lgn .c{width:100%;max-width:340px;text-align:center}#lgn h1{font-size:30px;color:#d4aa4f;margin:0 0 6px}#lgn p{margin:0 0 18px;opacity:.85;font-size:15px}#lgn input{width:100%;box-sizing:border-box;margin:6px 0;padding:14px;border-radius:12px;border:1px solid #8a6d2f;background:#2a1a0c;color:#f3e6c4;font-size:16px}#lgn button{width:100%;margin-top:10px;padding:14px;border:0;border-radius:12px;background:#d4aa4f;color:#2a1a0c;font-size:17px;font-weight:700}#lgn .e{color:#ffb4a8;min-height:20px;margin-top:10px;font-size:14px}';
  let box=null;
  const mount=()=>{if(box)return box;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);box=document.createElement('div');box.id='lgn';
    box.innerHTML='<div class="c"><h1>🎲 Notre ludothèque</h1><p>Connectez-vous pour ouvrir votre armoire.</p><form id="lgf"><input id="lge" type="email" name="username" autocomplete="username" placeholder="E-mail" autocapitalize="off" required><input id="lgp" type="password" name="password" autocomplete="current-password" placeholder="Mot de passe" required><button type="submit">Se connecter</button></form><div class="e" id="lgm"></div></div>';
    document.body.appendChild(box);return box};
  const MSG={'auth/invalid-credential':'E-mail ou mot de passe incorrect.','auth/wrong-password':'E-mail ou mot de passe incorrect.','auth/user-not-found':'E-mail ou mot de passe incorrect.','auth/invalid-email':'Adresse e-mail invalide.','auth/too-many-requests':'Trop d’essais, réessayez dans quelques minutes.','auth/network-request-failed':'Pas de connexion internet.'};
  let dbP=null;
  const openDb=()=>{if(dbP)return dbP;dbP=new Promise(res=>{
    if(!window.firebase||!CFG.apiKey){
      const show=()=>{const b=mount();b.style.display='flex';b.querySelector('.c').innerHTML='<h1>🎲 Notre ludothèque</h1><p>La connexion n’a pas pu se charger (réseau ou bloqueur de contenu ?).</p><button id="lgr">Recharger la page</button><button id="lgo" style="background:#2a1a0c;color:#f3e6c4;border:1px solid #8a6d2f">Continuer hors connexion</button>';
        document.getElementById('lgr').onclick=()=>location.reload();document.getElementById('lgo').onclick=()=>{b.style.display='none';res(null)}};
      if(document.body)show();else document.addEventListener('DOMContentLoaded',show);return}
    let app,auth,fs;try{app=firebase.apps&&firebase.apps.length?firebase.app():firebase.initializeApp(CFG);auth=firebase.auth();fs=firebase.firestore();fs.settings({ignoreUndefinedProperties:true})}catch(e){console.error(e);res(null);return}
    window.ludoLogout=()=>auth.signOut().then(()=>location.reload());
    const known=new Set(),mem={};
    const getCov=async h=>{if(mem[h])return mem[h];
      try{const s=await fs.doc('covers/'+h).get();if(s.exists){return mem[h]=s.data().d}}catch(e){console.error(e)}return''};
    const seen=()=>{try{(S.games||[]).forEach(g=>{if(typeof g.img=='string'&&g.img.startsWith('data:')){const h=hash(g.img);mem[h]=g.img;known.add(h)}})}catch(e){}};
    const hydrate=async d=>{if(!d||!Array.isArray(d.games))return d;seen();await Promise.all(d.games.map(async g=>{if(typeof g.img=='string'&&g.img.startsWith('cov:')){const h=g.img.slice(4);known.add(h);g.img=await getCov(h)}}));return d};
    const dehydrate=async d=>{const ps=[];(d.games||[]).forEach(g=>{if(typeof g.img=='string'&&g.img.startsWith('data:')){const h=hash(g.img);mem[h]=g.img;if(!known.has(h)){known.add(h);ps.push(fs.doc('covers/'+h).set({d:g.img}).catch(e=>{known.delete(h);throw e}))}g.img='cov:'+h}});await Promise.all(ps);return d};
    const db={doc:p=>{const r=fs.doc(p.replace(/^app\//,'couple/'));return{
      set:async o=>{await dehydrate(o);await r.set(o)},
      onSnapshot:(cb,err)=>r.onSnapshot(async s=>{if(!s.exists){cb({exists:false,data:()=>null});return}const d=await hydrate(JSON.parse(JSON.stringify(s.data())));cb({exists:true,data:()=>d})},err||(()=>{}))}}};
    let first=true;
    auth.onAuthStateChanged(u=>{
      if(u){if(box)box.style.display='none';res(db);return}
      const show=()=>{const b=mount();b.style.display='flex';const f=document.getElementById('lgf'),m=document.getElementById('lgm');
        f.onsubmit=async ev=>{ev.preventDefault();m.textContent='Connexion…';try{await auth.signInWithEmailAndPassword(document.getElementById('lge').value.trim(),document.getElementById('lgp').value)}catch(e){m.textContent=MSG[e&&e.code]||'Connexion impossible.'}}};
      if(document.body)show();else document.addEventListener('DOMContentLoaded',show)});
  });return dbP};
  window.claude={use:async k=>k=='assets'?assets:k=='downloads'?dl:k=='db'?openDb():null};
})();
