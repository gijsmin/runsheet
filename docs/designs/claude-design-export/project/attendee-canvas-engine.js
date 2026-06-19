/* attendee-canvas-engine.js — render artboards, per-artboard export, inline editing, interactions */
(function(){
  const ARTBOARDS = window.ARTBOARDS || [];
  const canvas = document.getElementById('canvas');

  /* group into sections preserving order */
  const sections = [];
  ARTBOARDS.forEach(ab=>{
    let s = sections.find(x=>x.id===ab.section);
    if(!s){ s={id:ab.section, title:ab.sectionTitle, sub:ab.sectionSub, items:[]}; sections.push(s); }
    s.items.push(ab);
  });

  sections.forEach(sec=>{
    const wrap = document.createElement('div');
    wrap.className = 'cv-section';
    wrap.innerHTML = `<div class="cv-section-h">${sec.title}</div><div class="cv-section-sub">${sec.sub||''}</div>`;
    const grid = document.createElement('div');
    grid.className = 'cv-grid';
    sec.items.forEach(ab=>{
      const frame = document.createElement('div');
      frame.className = 'frame';
      frame.innerHTML = `
        <div class="frame-bar">
          <span class="fl">${ab.label}</span>
          <span class="fdim">${ab.w}×${ab.h||'auto'}</span>
          <span class="grow"></span>
          <button class="xbtn" data-act="png">${SVG.download}PNG</button>
          <button class="xbtn" data-act="html">${SVG.download}HTML</button>
        </div>`;
      const root = document.createElement('div');
      root.className = 'ab' + (ab.phone ? ' phone-stage' : '');
      root.id = 'ab-' + ab.id;
      root.innerHTML = ab.html;
      frame.appendChild(root);
      frame.querySelector('[data-act="png"]').addEventListener('click', e=>exportPNG(root, ab, e.currentTarget));
      frame.querySelector('[data-act="html"]').addEventListener('click', ()=>exportHTML(root, ab));
      grid.appendChild(frame);
    });
    wrap.appendChild(grid);
    canvas.appendChild(wrap);
  });

  /* ───── Exports ───── */
  function toast(msg){
    const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show');
    clearTimeout(t._h); t._h=setTimeout(()=>t.classList.remove('show'),1900);
  }
  function fname(ab){ return ab.label.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase(); }

  function exportPNG(root, ab, btn){
    btn.classList.add('busy');
    html2canvas(root, { backgroundColor:null, scale:2, useCORS:true, logging:false }).then(cv=>{
      const a=document.createElement('a'); a.download=fname(ab)+'.png'; a.href=cv.toDataURL('image/png'); a.click();
      btn.classList.remove('busy'); toast('Saved '+fname(ab)+'.png');
    }).catch(err=>{ btn.classList.remove('busy'); toast('PNG export failed'); console.error(err); });
  }

  function exportHTML(root, ab){
    const css = document.getElementById('ab-style').textContent;
    const html = root.outerHTML;
    const doc = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Attendoor — ${ab.label}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
  html,body{margin:0;padding:0;background:#ECECEE;}
  body{min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:32px;font-family:'Inter',system-ui,sans-serif;}
${css}
</style>
</head>
<body>
${html}
</body>
</html>`;
    const blob = new Blob([doc], {type:'text/html'});
    const a=document.createElement('a'); a.download=fname(ab)+'.html'; a.href=URL.createObjectURL(blob); a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    toast('Saved '+fname(ab)+'.html');
  }

  /* ───── Inline field editing ───── */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function optionsFor(key){
    const f = FIELDS.find(x=>x.key===key);
    return (f && f.options) || [];
  }

  function openField(field){
    if(field.dataset.readonly || field.classList.contains('editing')) return;
    field.classList.add('editing');
    const val = field.querySelector('.val');
    const cur = val.textContent.trim();
    const type = field.dataset.type;
    val.style.display='none';

    let control;
    if(type==='select'){
      control=document.createElement('select'); control.className='fin';
      optionsFor(field.dataset.key).forEach(o=>{
        const op=document.createElement('option'); op.textContent=o; if(o===cur) op.selected=true; control.appendChild(op);
      });
    } else {
      control=document.createElement('input'); control.className='fin';
      control.type = (type==='email'?'email':type==='tel'?'tel':'text');
      control.value=cur;
    }
    const row=document.createElement('div'); row.className='editrow';
    const ok=document.createElement('button'); ok.className='fbtn ok'; ok.title='Save'; ok.innerHTML=SVG.check;
    const cancel=document.createElement('button'); cancel.className='fbtn'; cancel.title='Cancel'; cancel.innerHTML=SVG.x;
    row.appendChild(control); row.appendChild(ok); row.appendChild(cancel);
    field.appendChild(row);
    control.focus(); if(control.select) control.select();

    control.addEventListener('keydown', e=>{
      if(e.key==='Enter'){ e.preventDefault(); saveField(field); }
      if(e.key==='Escape'){ e.preventDefault(); cancelField(field); }
    });
  }

  function saveField(field){
    const control=field.querySelector('.fin'); if(!control) return;
    const v=control.value.trim();
    const type=field.dataset.type;
    field.querySelectorAll('.ferr').forEach(n=>n.remove());
    if(type==='email' && v && !EMAIL_RE.test(v)){
      field.classList.add('invalid');
      const err=document.createElement('div'); err.className='ferr'; err.innerHTML=SVG.warn+'<span>Enter a valid email address</span>';
      field.appendChild(err);
      return;
    }
    field.classList.remove('invalid');
    const val=field.querySelector('.val');
    val.textContent = v || '—';
    val.classList.toggle('empty', !v);
    closeEdit(field);
    if(v !== field.dataset.orig) field.classList.add('dirty'); else field.classList.remove('dirty');
    updateUnsaved(field.closest('.pane'));
  }

  function cancelField(field){
    field.classList.remove('invalid');
    closeEdit(field);
  }
  function closeEdit(field){
    field.querySelectorAll('.editrow,.ferr').forEach(n=>n.remove());
    const val=field.querySelector('.val'); if(val) val.style.display='';
    field.classList.remove('editing');
  }

  function updateUnsaved(pane){
    if(!pane) return;
    const bar = pane.querySelector('[data-unsaved]');
    if(!bar) return;
    const n = pane.querySelectorAll('.field.dirty').length;
    const cnt = bar.querySelector('[data-uct]');
    if(n>0){ bar.style.display=''; if(cnt) cnt.textContent = n + (n===1?' unsaved change':' unsaved changes'); }
    else bar.style.display='none';
  }

  /* ───── Delegated interactions ───── */
  canvas.addEventListener('click', e=>{
    // field edit buttons
    const ok=e.target.closest('.fbtn.ok'); if(ok){ saveField(ok.closest('.field')); return; }
    const cancelBtn=e.target.closest('.fbtn:not(.ok)'); if(cancelBtn){ cancelField(cancelBtn.closest('.field')); return; }
    // open field
    const field=e.target.closest('.field');
    if(field && !e.target.closest('.editrow') && !e.target.closest('.fin')){ openField(field); return; }

    // unsaved bar: save all / discard
    const saveAll=e.target.closest('[data-saveall]');
    if(saveAll){ const pane=saveAll.closest('.pane'); pane.querySelectorAll('.field.dirty').forEach(f=>{f.classList.remove('dirty');f.dataset.orig=f.querySelector('.val').textContent;}); updateUnsaved(pane); toast('Changes saved · logged to activity'); return; }
    const discard=e.target.closest('[data-discard]');
    if(discard){ const pane=discard.closest('.pane'); pane.querySelectorAll('.field.dirty').forEach(f=>{f.classList.remove('dirty'); const val=f.querySelector('.val'); val.textContent=f.dataset.orig; val.classList.remove('empty');}); updateUnsaved(pane); return; }

    // filter chips (single-select within a row)
    const fc=e.target.closest('.fchip');
    if(fc && fc.parentElement.classList.contains('fchips')){
      fc.parentElement.querySelectorAll('.fchip').forEach(c=>c.classList.remove('active'));
      fc.classList.add('active'); return;
    }

    // expand assigned item detail (where IDs live)
    const more=e.target.closest('.moreb');
    if(more){ const arow=more.closest('.arow'); toggleDetail(arow); return; }

    // grouped parent expand
    const gp=e.target.closest('[data-grp]');
    if(gp){ const grp=gp.closest('.grp'); grp.classList.toggle('open'); return; }

    // catalog item select (assign drawer)
    const ci=e.target.closest('[data-catalog]');
    if(ci){ const dr=ci.closest('[data-drawer]'); if(dr){ dr.querySelectorAll('[data-catalog]').forEach(x=>x.classList.remove('sel')); ci.classList.add('sel'); } return; }

    // quantity stepper
    const step=e.target.closest('[data-step]');
    if(step){ stepQty(step); return; }
  });

  function toggleDetail(arow){
    if(!arow) return;
    const id=arow.dataset.item;
    const it=ITEMS.find(x=>x.id===id);
    let det=arow.querySelector('.arow-detail');
    if(det){ det.remove(); return; }
    if(!it || !it.detail) return;
    det=document.createElement('div'); det.className='arow-detail';
    det.innerHTML=Object.entries(it.detail).map(([k,v])=>`<div class="kv"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
    arow.appendChild(det);
  }

  function stepQty(btn){
    const wrap=btn.closest('[data-qty]');
    const out=wrap.querySelector('[data-qtyval]');
    let n=parseInt(out.textContent,10)||1;
    n += (btn.dataset.step==='up'?1:-1);
    n=Math.max(1,Math.min(20,n));
    out.textContent=n;
    // update preview + confirm label
    const dr=btn.closest('[data-drawer]');
    if(dr){
      const conf=dr.querySelector('[data-confirm]');
      if(conf) conf.textContent = n===1 ? 'Assign 1 item instance' : `Assign ${n} item instances`;
      const pv=dr.querySelector('[data-preview]');
      if(pv){
        const name=dr.querySelector('[data-selname]') ? dr.querySelector('[data-selname]').textContent : 'Weekend Ticket';
        pv.innerHTML = Array.from({length:n},(_,i)=>`<div class="pvrow"><span class="pvdot"></span>${name} — Instance ${i+1}</div>`).join('');
      }
      const note=dr.querySelector('[data-prevnote]');
      if(note) note.textContent = `Creates ${n} separate item instance${n>1?'s':''}.`;
    }
  }

  /* init unsaved bars + any pre-baked dirty states */
  document.querySelectorAll('.pane').forEach(p=>updateUnsaved(p));
})();
