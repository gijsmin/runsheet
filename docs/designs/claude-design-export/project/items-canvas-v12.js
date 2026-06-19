/* items-canvas.js — assembles the canvas, wires per-artboard PNG/HTML export. */
(function(){
  const ABS = window.ARTBOARDS;
  let CSS_TEXT = '';
  fetch('items-canvas-v12.css').then(function(r){ return r.text(); }).then(function(t){ CSS_TEXT = t; }).catch(function(){});

  const FONT_LINKS =
    '<link rel="preconnect" href="https://fonts.googleapis.com">' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">';

  const SEC_META = {
    'Grouped list': ['A', 'One row per item / accreditation, not per date. A collapsed group row carries the icon, name, category + location, total quantity, a single group status, the download action when relevant, and info + more. Allocation preview chips (“2× Sat Jun 20”) keep the breakdown visible without expanding, and a many-date item adds an “N assigned across M dates” summary line. The info dialog is the single home for everything informational — description, assignment metadata, activity, raw allocation records — so the list itself stays operational.'],
    'Expand to edit': ['B', 'There is no separate read-only allocation view. Expanding a group reveals its allocations as editable rows immediately — context, fulfilment state, and a quantity stepper. Status is shown on a row only when it differs (a pending allocation); a fully-approved group never repeats “Approved”. Large ranges show the first 8 with “Show N more” / “Collapse”. Items with no date restriction expand to a single quantity row.'],
    'Edit states': ['C', 'The editing surface in motion. A changed row shows an “Unsaved” marker and enables Done; an unchanged group keeps Done disabled. One row shows its in-place saving state without blocking the group; another shows the issued-quantity guard — quantity cannot drop below the count already issued, with an inline reason and a per-row revert.'],
    'Empty states': ['D', 'The states that keep the list honest: no items assigned yet, no search matches, everything filtered out, and a group whose allocations are all issued so there is nothing left to edit. Each keeps the toolbar and offers the one obvious next step.'],
    'Mobile': ['E', 'The same grouped model on a phone-sized attendee detail pane: collapsed group rows with status + preview chips, a tap to expand into nested allocation rows, and an edit sheet that reuses the per-allocation steppers and the issued-quantity guard. Assign is disabled while editing allocations so the two states never overlap.'],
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
