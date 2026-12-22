  /* Compatibilité hors claude.ai : photos réduites, export de fichier. */
  const toURL=b=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(b)});
  const recompress=b=>new Promise((ok,ko)=>{const u=URL.createObjectURL(b),im=new Image();
    im.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,360/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.72))};
    im.onerror=()=>{URL.revokeObjectURL(u);toURL(b).then(ok,ko)};im.src=u});
  const assets={upload:async b=>({url:await recompress(b)})};
  const dl={save:async o=>{const t=typeof o.data=='string'?o.data:JSON.stringify(o.data);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=o.filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}};
