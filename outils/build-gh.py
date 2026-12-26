#!/usr/bin/env python3
"""Fabrique les versions GitHub à partir de l'appli.
Usage : python3 build-gh.py famille|couple|source entrée.html sortie.html [config.json]
- Les fichiers shim-*.js et app-share.js sont lus à côté de ce script.
- Les remplacements personnels (noms, exemples) ne sont PAS dans le dépôt public :
  s'ils existent, ils sont lus dans build-local.json (fichier local, ignoré par git),
  sous la forme {"remplacements": [["texte à remplacer", "texte neutre"], ...]}.
- Une entrée déjà nettoyée (source/appli-source.html) se fabrique sans ce fichier."""
import re,sys,json,os
HERE=os.path.dirname(os.path.abspath(__file__))
mode,src,dst=sys.argv[1:4]
cfgp=sys.argv[4] if len(sys.argv)>4 else os.path.join(HERE,'cfg.json')
s=open(src,encoding='utf-8').read()
def sub(pat,rep,flags=re.S):
    global s
    s=re.sub(pat,rep,s,flags=flags)
if mode=='famille' and 'const DEV=true;' in s:
    s=s.replace('const DEV=true;','const DEV=false;')
    sub(r"/\*DEVUI\*/[\s\S]*?/\*DEVUI\*/","''")
sub(r"function seedFams\(\)\{if\(S\.fams\)return false;.*?return true\}","function seedFams(){return false}")
loc=os.path.join(HERE,'build-local.json')
if os.path.exists(loc):
    for a,b in json.load(open(loc,encoding='utf-8')).get('remplacements',[]):
        assert s.count(a)==1,('remplacement introuvable',a[:20])
        s=s.replace(a,b)
sub(r'<meta name="claude:search"[^>]*>',"")
s=s.replace('<title>Notre ludothèque','<title>Ludothèque',1)
if mode=='source':
    open(dst,'w',encoding='utf-8').write(s);print('ok source',len(s));sys.exit()
rd=lambda n:open(os.path.join(HERE,n),encoding='utf-8').read()
shim=rd('shim-%s.js'%mode).replace('/*COMMON*/',rd('shim-common.js'))
cfg=json.load(open(cfgp))
shim=shim.replace('/*CONFIG*/{}',json.dumps(cfg,ensure_ascii=False))
assert s.count("setTimeout(r,10000)")==1
s=s.replace("setTimeout(r,10000)","setTimeout(r,900000)")
V='10.12.2'
head=''.join('<script src="https://www.gstatic.com/firebasejs/%s/firebase-%s-compat.js"></script>'%(V,x) for x in ('app','auth','firestore'))
if mode=='couple':
    # clés de stockage distinctes (même domaine que la version famille)
    for k in ("'ludo_cmp'","'ludo'","'bdshown'"):
        assert k in s
    s=s.replace("'ludo_cmp'","'ludoC_cmp'").replace("getItem('ludo')","getItem('ludoC')").replace("setItem('ludo',","setItem('ludoC',").replace("'bdshown'","'bdshownC'")
    s=s.replace('<title>Ludothèque','<title>Notre ludothèque',1)
assert s.count('xname:d.xname}')==1
s=s.replace('xname:d.xname}','xname:d.xname,share:d.share,rcv:d.rcv}')
share=rd('app-share.js')
assert s.rstrip().endswith('</html>') and s.count('</body>')==1
s=s.replace('</body>','<script>'+share+'</script></body>')
i=s.index('<meta name="viewport"'); j=s.index('>',i)+1
s=s[:j]+'\n'+head+'<script>'+shim+'</script>'+s[j:]
open(dst,'w',encoding='utf-8').write(s)
print('ok',mode,len(s))
