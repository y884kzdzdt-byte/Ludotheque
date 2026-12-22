#!/usr/bin/env python3
"""Fabrique les versions GitHub à partir de l'appli source.
Usage : python3 build-gh.py famille|couple|source source.html sortie.html config.json"""
import re,sys,json
mode,src,dst=sys.argv[1:4]
s=open(src,encoding='utf-8').read()
def sub(pat,rep,cnt=1,flags=re.S):
    global s
    s,n=re.subn(pat,rep,s,flags=flags)
    assert n==cnt,(pat,n)
if mode=='famille':
    assert s.count('const DEV=true;')==1
    s=s.replace('const DEV=true;','const DEV=false;')
    sub(r"/\*DEVUI\*/[\s\S]*?/\*DEVUI\*/","''")
# aucune donnée perso dans le code
sub(r"function seedFams\(\)\{if\(S\.fams\)return false;.*?return true\}","function seedFams(){return false}")
assert s.count("HOME_DEF='Chez les NomA’s'")==1
s=s.replace("HOME_DEF='Chez les NomA’s'","HOME_DEF='Chez nous'")
assert s.count('ex. NomB')==1
s=s.replace('ex. NomB','ex. Martin')
assert s.count('const XN_DEF="NomA’s";')==1
s=s.replace('const XN_DEF="NomA’s";','const XN_DEF="Ma famille";')
sub(r'<meta name="claude:search"[^>]*>',"")
s=s.replace('<title>Notre ludothèque','<title>Ludothèque',1)
if mode=='source':
    open(dst,'w',encoding='utf-8').write(s);print('ok source',len(s));sys.exit()
common=open('/home/claude/shim-common.js',encoding='utf-8').read()
shim=open('/home/claude/shim-%s.js'%mode,encoding='utf-8').read().replace('/*COMMON*/',common)
head=''
cfg=json.load(open(sys.argv[4]))
shim=shim.replace('/*CONFIG*/{}',json.dumps(cfg,ensure_ascii=False))
if mode=='couple':
    # clés de stockage distinctes (même domaine que la version famille)
    for k in ("'ludo_cmp'","'ludo'","'bdshown'"):
        assert k in s
    s=s.replace("'ludo_cmp'","'ludoC_cmp'").replace("getItem('ludo')","getItem('ludoC')").replace("setItem('ludo',","setItem('ludoC',").replace("'bdshown'","'bdshownC'")
    assert s.count("setTimeout(r,10000)")==1
    s=s.replace("setTimeout(r,10000)","setTimeout(r,900000)")
    s=s.replace('<title>Ludothèque','<title>Notre ludothèque',1)
    V='10.12.2'
    head=''.join('<script src="https://www.gstatic.com/firebasejs/%s/firebase-%s-compat.js"></script>'%(V,x) for x in ('app','auth','firestore'))
assert s.count('xname:d.xname}')==1
s=s.replace('xname:d.xname}','xname:d.xname,share:d.share}')
share=open('/home/claude/app-share.js',encoding='utf-8').read()
assert s.rstrip().endswith('</html>') and s.count('</body>')==1
s=s.replace('</body>','<script>'+share+'</script></body>')
i=s.index('<meta name="viewport"'); j=s.index('>',i)+1
s=s[:j]+'\n'+head+'<script>'+shim+'</script>'+s[j:]
open(dst,'w',encoding='utf-8').write(s)
print('ok',mode,len(s))
