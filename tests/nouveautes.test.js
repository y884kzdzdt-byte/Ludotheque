// Test : fenêtre Nouveautés (nouvel utilisateur, utilisateur existant, visite en attente, bouton de revue).
const {chromium}=require('playwright');const FILE=process.argv[2]||'/tmp/fam.html';let bad=0;
const eq=(n,c)=>{if(!c){bad++;console.log('ÉCHEC',n)}else console.log('ok',n)};
(async()=>{const b=await chromium.launch();
const cas=async(init)=>{const ctx=await b.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(init);await ctx.route(/gstatic|googleapis/,r=>r.abort());const p=await ctx.newPage();await p.goto('file://'+FILE);await p.waitForTimeout(700);if(await p.$('#lgg'))await p.click('#lgg');await p.waitForTimeout(2500);return p};
const open=p=>p.evaluate(()=>!!document.getElementById('nvx')&&document.getElementById('ov').classList.contains('on'));
let p=await cas("localStorage.ludoTour='1'");eq('utilisateur existant (visite faite, pas de ludoVer) : fenêtre affichée',await open(p));
eq('… et version mémorisée',await p.evaluate(()=>localStorage.ludoVer)==await p.evaluate(()=>APPV));
await p.click('#nvx');await p.waitForTimeout(300);eq('… fermée par le bouton',!(await open(p)));
p=await cas("localStorage.ludoTour='1';localStorage.ludoVer='2.7.11'");eq('version précédente : fenêtre affichée',await open(p));
p=await cas("localStorage.ludoTour='1';localStorage.ludoVer='2.8.3'");eq('déjà vue : pas de fenêtre',!(await open(p)));
p=await cas("");eq('nouvel utilisateur : pas de fenêtre (visite guidée à la place)',!(await open(p)));
eq('… version marquée en silence',(await p.evaluate(()=>localStorage.ludoVer))==(await p.evaluate(()=>APPV)));
p=await cas("localStorage.ludoTour='1';localStorage.ludoVer='2.8.3'");await p.evaluate(()=>woodSheet());await p.waitForTimeout(300);await p.evaluate(()=>document.querySelector('[data-st=dn]').click());await p.click('#dnw');await p.waitForTimeout(300);eq('bouton « Revoir les nouveautés »',await open(p));
await b.close();process.exit(bad?1:0)})();
