/* items-canvas.js — assembles the canvas, wires per-artboard PNG/HTML export. */
(function(){
  const ABS = window.ARTBOARDS;
  let CSS_TEXT = '';
  fetch('items-canvas-v11.css').then(function(r){ return r.text(); }).then(function(t){ CSS_TEXT = t; }).catch(function(){});

  const FONT_LINKS =
    '<link rel="preconnect" href="https://fonts.googleapis.com">' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">';

  const SEC_META = {
    'Items list': ['A', 'The full management surface. The Items tab is a flat, explicit list — one row per item + date group, "{qty}× {item} · {date}". Quantity is grouped only within the same item, date, and active state; the same item on two dates is two rows. No parent grouping, no chips, no trees — clarity over clever grouping, with search and filters to handle long lists (a 20-date item is simply 20 compact rows).'],
    'Edit':   ['B', 'Because every row is one item+date group, editing is simple and local. Clicking a row opens the edit form for just that group: quantity stepper + item selector, and a date control when the item supports dates. Raising the quantity offers "Save & approve new copy"; changing the date moves that group. No parent date-group editor is needed.'],
    'Assign': ['C', 'Date-aware assignment: single-select chips, multi-select chips, or a searchable multi-select dropdown for many dates. Quantity applies per date ("2 per selected date · 4 total") and the draft previews one row per item+date, so the result matches the flat list exactly. Multiple different items collect into one draft.'],
    'Inspect': ['D', 'Inspect-only info dialog — no Edit, no internal IDs — and always about one item+date group. Quantity 1 shows read-only facts; quantity > 1 lists the individual vouchers/tickets with their own download. No multi-date parent dialog.'],
    'Overview': ['E', 'The Overview tab is a preview, not the management surface, so it may summarize. It shows the most important rows (pending first, then issued/downloadable), capped at 5, and may collapse a repeated multi-date item into a single summary row — something the Items tab never does. Rows open the info dialog, never edit.'],
    'Mobile': ['F', 'The same flat model as a phone-sized attendee detail pane: tabs, compact item+date rows (no cards, no chips, no nested rows), a row tap opens the edit sheet, the info icon opens the detail sheet, and bottom sheets cover multi-date assign and the nested date selector.'],
  };

  function el(html){ const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function dl(blob, name){
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 3000);
  }

  function exportPNG(stage, ab, btn){
    const html = btn.innerHTML; btn.classList.add('busy'); btn.textContent = 'Rendering…';
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve())
      .then(function(){
        return html2canvas(stage, {
          backgroundColor: '#f0eee9', scale: 2, useCORS: true, logging: false,
          width: stage.offsetWidth, height: stage.offsetHeight,
          windowWidth: stage.offsetWidth, windowHeight: stage.offsetHeight,
        });
      })
      .then(function(canvas){ return new Promise(function(res){ canvas.toBlob(res, 'image/png'); }); })
      .then(function(blob){ dl(blob, ab.id + '-' + ab.label.split('·')[1].trim().toLowerCase().replace(/[^a-z0-9]+/g,'-') + '.png'); })
      .catch(function(e){ console.error(e); alert('PNG export failed: ' + e.message); })
      .then(function(){ btn.classList.remove('busy'); btn.innerHTML = html; });
  }

  function exportStandaloneHTML(stage, ab){
    const css = CSS_TEXT || '';
    const doc =
      '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
      '<title>Attendoor — ' + ab.label + '</title>' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      FONT_LINKS +
      '<style>' + css + '</style>' +
      '<style>html,body{margin:0;background:#f0eee9;font-family:Inter,system-ui,sans-serif;}' +
      '.export-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:40px;box-sizing:border-box;}</style>' +
      '</head><body><div class="export-wrap">' + stage.outerHTML + '</div></body></html>';
    dl(new Blob([doc], { type: 'text/html' }), ab.id + '-' + ab.label.split('·')[1].trim().toLowerCase().replace(/[^a-z0-9]+/g,'-') + '.html');
  }

  function makeArtboard(ab){
    const wrap = el('<div class="ab" data-ab="' + ab.id + '"></div>');
    const bar = el('<div class="ab-bar"></div>');
    bar.appendChild(el('<div class="ab-lab"><span class="l1">' + ab.label + '</span><span class="l2">' + ab.sub + '</span></div>'));
    bar.appendChild(el('<span class="grow"></span>'));
    const pngBtn = el('<button class="ab-act" title="Download this artboard as PNG">' + window.IR.SVG.png + 'PNG</button>');
    const htmlBtn = el('<button class="ab-act" title="Download this artboard as standalone HTML">' + window.IR.SVG.code + 'HTML</button>');
    bar.appendChild(pngBtn); bar.appendChild(htmlBtn);

    const stage = el('<div class="ab-stage"></div>');
    if (ab.w === 390) {
      stage.setAttribute('style', 'width:390px;height:844px;overflow:hidden;border-radius:30px;border:1px solid var(--border-2);box-shadow:0 12px 40px rgba(20,20,30,0.10);padding:0;');
    } else {
      stage.setAttribute('style', 'padding:20px;');
    }
    stage.innerHTML = ab.render();

    pngBtn.addEventListener('click', function(){ exportPNG(stage, ab, pngBtn); });
    htmlBtn.addEventListener('click', function(){ exportStandaloneHTML(stage, ab); });

    wrap.appendChild(bar); wrap.appendChild(stage);
    return wrap;
  }

  function build(){
    const root = document.getElementById('cv-root');
    const groups = [];
    ABS.forEach(function(ab){
      let g = groups.find(function(x){ return x.name === ab.group; });
      if (!g) { g = { name: ab.group, items: [] }; groups.push(g); }
      g.items.push(ab);
    });
    groups.forEach(function(g){
      const meta = SEC_META[g.name] || ['', ''];
      const sec = el('<section class="cv-sec"></section>');
      sec.appendChild(el('<div class="cv-sec-h"><span class="n">' + meta[0] + '</span><span class="t">' + g.name + '</span></div>'));
      sec.appendChild(el('<p style="font-size:12.5px;color:var(--text-muted);max-width:760px;margin:8px 0 0;line-height:1.55">' + meta[1] + '</p>'));
      const row = el('<div class="cv-row"></div>');
      g.items.forEach(function(ab){ row.appendChild(makeArtboard(ab)); });
      sec.appendChild(row);
      root.appendChild(sec);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
