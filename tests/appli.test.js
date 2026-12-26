// Tests 2 et 3 : suivi des suppressions + clés identiques appli/fusion, dates (minuit local), champs conservés par adopt().
const {chromium}=require('playwright');const fs=require('fs');
const FILE=process.argv[2]||'/tmp/fam.html';let bad=0;
const eq=(n,c)=>{if(!c){bad++;console.log('ÉCHEC',n)}else console.log('ok',n)};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},timezoneId:'Pacific/Auckland'});
await ctx.addInitScript("localStorage.ludoTour='1';localStorage.ludoVer='9'");await ctx.route(/gstatic|googleapis/,r=>r.abort());
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+FILE);await p.waitForTimeout(600);if(await p.$('#lgg'))await p.click('#lgg');await p.waitForTimeout(300);
// suivi des suppressions
const r=await p.evaluate(async()=>{S.games=[{id:'g1',name:'U',st:'own',min:2,max:4,dur:30,age:8,tags:[],added:'2026-01-01',note:'',plays:[{i:'p1'},{d:'2026-01-01',w:['A']}],ext:[{id:'e1',name:'E'}]},{id:'g2',name:'D',st:'own',min:2,max:4,dur:30,age:8,tags:[],added:'2026-01-01',note:'',plays:[]}];S.players=['Ana','Bob'];S.pi={Ana:{e:'x'}};await save();
 S.games[0].plays.splice(1,1);S.games[0].ext=[];S.games=S.games.filter(g=>g.id!='g2');S.players=['Ana'];await save();const d1=JSON.parse(JSON.stringify(S.del));
 S.games.push({id:'g2',name:'D',st:'own',min:2,max:4,dur:30,age:8,tags:[],added:'2026-01-01',note:'',plays:[]});await save();return{d1,d2:S.del.g.g2,key:pKey({d:'2026-01-01',w:['A']})}});
eq('jeu supprimé noté',r.d1.g.g2>0);eq('joueur supprimé noté',r.d1.pl.Bob>0);eq('extension supprimée notée',r.d1.e['g1/e1']>0);
eq('partie supprimée notée (clé hachée)',Object.keys(r.d1.p).some(k=>k=='g1/'+r.key));eq('jeu rajouté : négatif',r.d2<0);
// clé identique à celle de la fusion
const src=fs.readFileSync(__dirname+'/../outils/shim-common.js','utf8');const w={};new Function('window',src.slice(src.indexOf('const isObj='),src.indexOf('window.__dk=pk;')+15))(w);
eq('clé appli = clé fusion',w.__dk({d:'2026-01-01',w:['A']})==r.key);
// adopt : tous les champs enregistrés survivent
const keys=[...new Set([...fs.readFileSync(FILE,'utf8').matchAll(/\bS\.([A-Za-z_]\w*)\s*=[^=]/g)].map(m=>m[1]))].filter(k=>!['games','players'].includes(k));
const html=fs.readFileSync(FILE,'utf8'),ad=html.slice(html.indexOf('function adopt('),html.indexOf('function adopt(')+1500);
const lost=keys.filter(k=>!new RegExp('\\b'+k+'\\s*:\\s*d\\.'+k+'\\b|\\b'+k+'\\b\\s*[,}]').test(ad)&&!new RegExp('d\\.'+k+'\\b').test(ad));
eq('adopt conserve tous les champs'+(lost.length?' (perdus : '+lost.join(',')+')':''),lost.length==0);
// dates : minuit local (Nouvelle-Zélande)
const dt=await p.evaluate(()=>{const d=new Date(2026,11,25,0,30);return{y:ymd(d)}});eq('ymd en heure locale à 00h30',dt.y=='2026-12-25');
eq('aucune erreur JS',errs.length==0);if(errs.length)console.log(errs);
await b.close();process.exit(bad?1:0)})();
