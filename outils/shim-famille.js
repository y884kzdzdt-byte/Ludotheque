(function(){
  /* Version famille : les données restent dans ce navigateur (localStorage). */
  /*COMMON*/
  const CFG=/*CONFIG*/{};
  let shP=null;
  const loadFb=()=>new Promise((ok,ko)=>{if(window.firebase&&firebase.firestore)return ok();
    const add=(x,cb)=>{const s=document.createElement('script');s.src='https://www.gstatic.com/firebasejs/10.12.2/firebase-'+x+'-compat.js';s.onload=cb;s.onerror=()=>ko(new Error('Pas de connexion internet.'));document.head.appendChild(s)};
    add('app',()=>add('firestore',ok))});
  const openShare=()=>shP||(shP=loadFb().then(()=>{const app=firebase.apps&&firebase.apps.length?firebase.app():firebase.initializeApp(CFG);return mkShare(firebase.firestore(),false)}).catch(e=>{shP=null;throw e}));
  window.claude={use:async k=>k=='assets'?assets:k=='downloads'?dl:k=='share'?openShare():null};
})();
