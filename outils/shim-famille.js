(function(){
  /* Version famille : données dans ce navigateur (localStorage), ou dans un compte (Firestore users/{uid}). */
  /*COMMON*/
  const CFG=/*CONFIG*/{};
  const MK='ludoMode',lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},lsDel=k=>{try{localStorage.removeItem(k)}catch(e){}};
  let shP=null;
  const loadFb=()=>new Promise((ok,ko)=>{if(window.firebase&&firebase.firestore)return ok();
    const add=(x,cb)=>{const s=document.createElement('script');s.src='https://www.gstatic.com/firebasejs/10.12.2/firebase-'+x+'-compat.js';s.onload=cb;s.onerror=()=>ko(new Error('Pas de connexion internet.'));document.head.appendChild(s)};
    add('app',()=>add('firestore',ok))});
  const openShare=()=>shP||(shP=loadFb().then(()=>{const app=firebase.apps&&firebase.apps.length?firebase.app():firebase.initializeApp(CFG);return mkShare(firebase.firestore(),false)}).catch(e=>{shP=null;throw e}));
  /* ---------- comptes ---------- */
  const css='#lgn{position:fixed;inset:0;z-index:99999;background:#173528;display:none;align-items:center;justify-content:center;padding:20px;font-family:Georgia,serif;color:#f3e6c4;overflow:auto}#lgn .c{width:100%;max-width:340px;text-align:center}#lgn h1{font-size:30px;color:#d4aa4f;margin:0 0 6px}#lgn p{margin:0 0 14px;opacity:.85;font-size:15px}#lgn input{width:100%;box-sizing:border-box;margin:6px 0;padding:14px;border-radius:12px;border:1px solid #8a6d2f;background:#2a1a0c;color:#f3e6c4;font-size:16px}#lgn button{width:100%;margin-top:10px;padding:14px;border:0;border-radius:12px;background:#d4aa4f;color:#2a1a0c;font-size:17px;font-weight:700}#lgn button.s{background:#2a1a0c;color:#f3e6c4;border:1px solid #8a6d2f;font-weight:400}#lgn a{display:block;margin-top:14px;color:#d4aa4f;font-size:14px;text-decoration:underline;cursor:pointer}#lgn .e{color:#ffb4a8;min-height:20px;margin-top:10px;font-size:14px}#lgn .tabs{display:flex;gap:8px;margin:0 0 12px}#lgn .tabs button{margin:0;padding:10px;font-size:15px}#lgn small{display:block;opacity:.7;font-size:12px;margin-top:8px}';
  const MSG={'auth/invalid-credential':'E-mail ou mot de passe incorrect.','auth/wrong-password':'E-mail ou mot de passe incorrect.','auth/user-not-found':'E-mail ou mot de passe incorrect.','auth/invalid-email':'Adresse e-mail invalide.','auth/too-many-requests':'Trop d’essais, réessaie dans quelques minutes.','auth/network-request-failed':'Pas de connexion internet.','auth/email-already-in-use':'Un compte existe déjà avec cet e-mail : connecte-toi.','auth/weak-password':'Mot de passe trop court (6 caractères minimum).'};
  let box=null;
  const mount=()=>{if(box)return box;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);box=document.createElement('div');box.id='lgn';document.body.appendChild(box);return box};
  let dbP=null,AUTH=null,USER=null,SIGN=false,FS=null;
  const ready=f=>{if(document.body)f();else document.addEventListener('DOMContentLoaded',f)};
  const openDb=()=>{if(dbP)return dbP;dbP=new Promise(res=>{
    if(!window.firebase||!CFG.apiKey){res(null);return}
    let fs;try{const app=firebase.apps&&firebase.apps.length?firebase.app():firebase.initializeApp(CFG);AUTH=firebase.auth();AUTH.languageCode='fr';fs=firebase.firestore();fs.settings({ignoreUndefinedProperties:true});FS=fs}catch(e){console.error(e);res(null);return}
    let done=false;
    const finish=(u)=>{if(done)return;done=true;USER=u;if(box)box.style.display='none';res(u?mkDb(fs,'users/'+u.uid+'/data/state','users/'+u.uid+'/covers'):null)};
    AUTH.onAuthStateChanged(u=>{
      if(SIGN)return;
      if(u&&!done){finish(u);return}
      if(done)return;
      if(lsGet(MK)=='guest'){finish(null);return}
      ready(()=>showLogin(fs,finish))});
  });return dbP};
  function showLogin(fs,finish){
    const b=mount();b.style.display='flex';let mode='in';
    const draw=()=>{
      b.innerHTML='<div class="c"><h1>🎲 Ludothèque</h1><p>Ton armoire de jeux, sauvegardée et retrouvée sur tous tes appareils.</p><div class="tabs"><button type="button" class="'+(mode=='in'?'':'s')+'" id="lgt1">Connexion</button><button type="button" class="'+(mode=='up'?'':'s')+'" id="lgt2">Créer un compte</button></div>'+
      '<form id="lgf"><input id="lge" type="email" name="username" autocomplete="username" placeholder="E-mail" autocapitalize="off" required><input id="lgp" type="password" name="password" autocomplete="'+(mode=='in'?'current-password':'new-password')+'" placeholder="Mot de passe'+(mode=='up'?' (6 caractères min.)':'')+'" required>'+
      (mode=='up'?'<input id="lgc" type="text" placeholder="Code d’invitation" autocapitalize="off" autocomplete="off" required><small>Le code t’a été donné par la personne qui t’invite. Tes jeux seront enregistrés en ligne, rattachés à ton compte.</small>':'')+
      '<button type="submit">'+(mode=='in'?'Se connecter':'Créer mon compte')+'</button></form><div class="e" id="lgm"></div>'+(mode=='in'?'<a id="lgw">Mot de passe oublié ?</a>':'')+'<a id="lgg">Continuer sans compte</a><small>Sans compte, tes jeux restent dans ce navigateur seulement.</small></div>';
      const m=document.getElementById('lgm');
      document.getElementById('lgt1').onclick=()=>{mode='in';draw()};document.getElementById('lgt2').onclick=()=>{mode='up';draw()};
      document.getElementById('lgg').onclick=()=>{lsSet(MK,'guest');finish(null)};
      const w=document.getElementById('lgw');if(w)w.onclick=async()=>{const e=document.getElementById('lge').value.trim();if(!e){m.textContent='Écris d’abord ton e-mail ci-dessus.';return}
        try{await AUTH.sendPasswordResetEmail(e)}catch(x){if(x&&x.code!='auth/user-not-found'&&x.code!='auth/invalid-email'){m.textContent=MSG[x.code]||'Envoi impossible.';return}if(x.code=='auth/invalid-email'){m.textContent=MSG[x.code];return}}
        m.style.color='#bfe8c0';m.textContent='Si ce compte existe, un e-mail pour changer le mot de passe vient d’être envoyé (regarde aussi les courriers indésirables).'};
      document.getElementById('lgf').onsubmit=async ev=>{ev.preventDefault();const e=document.getElementById('lge').value.trim(),p=document.getElementById('lgp').value;m.style.color='';
        try{
          if(mode=='in'){m.textContent='Connexion…';await AUTH.signInWithEmailAndPassword(e,p)}
          else{const inv=normInv(document.getElementById('lgc').value);if(!inv){m.textContent='Code d’invitation manquant.';return}
            m.textContent='Création du compte…';SIGN=true;let cr;try{cr=await AUTH.createUserWithEmailAndPassword(e,p)}catch(x){SIGN=false;throw x}
            try{await fs.doc('users/'+cr.user.uid+'/meta/ok').set({inv,t:Date.now()})}
            catch(x){try{await cr.user.delete()}catch(y){}try{await AUTH.signOut()}catch(y){}SIGN=false;m.textContent=(x&&x.code=='permission-denied')?'Code d’invitation incorrect.':'Création impossible, réessaie.';return}
            SIGN=false;finish(cr.user)}
        }catch(x){m.textContent=MSG[x&&x.code]||'Opération impossible.'}};
    };draw()}
  /* Pour l'écran « Compte » des réglages */
  window.ludoAcct={get email(){return USER?USER.email:null},get guest(){return !USER},
    logout:async()=>{try{await AUTH.signOut()}catch(e){}lsDel('ludo');lsDel(MK);location.reload()},
    login:()=>{lsDel(MK);location.reload()}};
  window.claude={use:async k=>k=='assets'?assets:k=='downloads'?dl:k=='db'?openDb():k=='share'?(async()=>{await openDb();return USER&&FS?mkShare(FS,true,USER.uid):openShare()})():null};
})();
