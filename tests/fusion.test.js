// Test 1 : fusion de deux appareils (ajouts, suppressions, retour d'un élément supprimé).
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','outils','shim-common.js'),'utf8');
const a=src.indexOf('const isObj='),b=src.indexOf('window.__dk=pk;')+'window.__dk=pk;'.length;
const win={};new Function('window',src.slice(a,b))(win);
const M=win.__mergeState,pk=win.__dk;let bad=0;
const eq=(n,c)=>{if(!c){bad++;console.log('ÉCHEC',n)}else console.log('ok',n)};
const J=o=>JSON.parse(JSON.stringify(o));
const base={games:[{id:'a',name:'A',plays:[{i:'p1'},{i:'p2'}],ext:[{id:'x1',name:'E1'}]},{id:'b',name:'B',plays:[]}],players:['X','Y'],pi:{X:{e:1},Y:{e:2}},bd:{Y:'2015-01-01'}};
// A supprime un jeu, une partie, une extension, un joueur
const A=J(base);A.games=A.games.filter(g=>g.id!='b');A.games[0].plays=[{i:'p1'}];A.games[0].ext=[];A.players=['X'];delete A.pi.Y;delete A.bd.Y;
A.del={g:{b:5},pl:{Y:5},p:{['a/'+pk({i:'p2'})]:5},e:{'a/x1':5},};
// B (ancien) ajoute un jeu et une partie
const B=J(base);B.games.push({id:'c',name:'C',plays:[]});B.games[0].plays.push({i:'p3'});
let r=M(A,B);
eq('jeu supprimé ne revient pas',!r.games.some(g=>g.id=='b'));
eq('jeu ajouté ailleurs conservé',r.games.some(g=>g.id=='c'));
eq('partie supprimée ne revient pas',!r.games[0].plays.some(p=>p.i=='p2'));
eq('partie ajoutée ailleurs conservée',r.games[0].plays.some(p=>p.i=='p3'));
eq('extension supprimée ne revient pas',r.games[0].ext.length==0);
eq('joueur supprimé ne revient pas',!r.players.includes('Y')&&!r.pi.Y&&!r.bd.Y);
// Sens inverse : B fusionne avec A distant
r=M(B,A);
eq('sens inverse : jeu supprimé absent',!r.games.some(g=>g.id=='b'));
eq('sens inverse : joueur absent',!r.players.includes('Y'));
// Réapparition (valeur négative plus récente)
const C=J(A);C.games.push({id:'b',name:'B',plays:[]});C.del.g.b=-9;
r=M(C,A);eq('jeu rajouté après suppression revient',r.games.some(g=>g.id=='b'));
r=M(A,C);eq('… même fusionné dans l’autre sens',r.games.some(g=>g.id=='b'));
process.exit(bad?1:0);
