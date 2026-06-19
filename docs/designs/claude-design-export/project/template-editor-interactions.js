/* Template editor canvas — custom HEX colour picker.
   Scoped per-artboard (the clicked control's nearest .frame). Preset swatches,
   the native colour well, and the editable hex field all stay in sync and apply
   live to the rendered attendee page (.page) / page-background layer (.canvas)
   in that same frame. Delegated, so it works on React-injected nodes. */
(function () {
  function norm(s) { return (s || '').replace(/[^0-9a-fA-F]/g, '').slice(0, 6).toUpperCase(); }

  function applyColor(scope, role, hex) {
    if (!scope || hex.length !== 6) return;
    var v = '#' + hex;
    var page = scope.querySelector('.page');
    var canvas = scope.querySelector('.canvas');
    if (role === 'accent' && page) {
      page.style.setProperty('--tpl-accent', v);
      page.style.setProperty('--tpl-accent-soft', v + '22');
    } else if (role === 'contentbg' && page) {
      page.style.backgroundColor = v;
    } else if (role === 'pagebg' && canvas) {
      canvas.style.backgroundColor = v;
    } else if (role === 'text' && page) {
      page.style.color = v;
      page.querySelectorAll('p, li, h1, h2').forEach(function (e) { e.style.color = v; });
    }
  }

  function selectSwatch(field, hex) {
    field.querySelectorAll('.swrow .sw').forEach(function (s) {
      if (s.classList.contains('sw-custom')) return;
      s.classList.toggle('on', norm(s.dataset.hex) === hex);
    });
  }

  function sync(field, frame, hex, role) {
    var hexin = field.querySelector('.hexin');
    var well = field.querySelector('.sw-color');
    if (hexin) hexin.value = hex;
    if (well && hex.length === 6) well.value = '#' + hex;
    applyColor(frame, role, hex);
    selectSwatch(field, hex);
  }

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t.classList) return;
    if (t.classList.contains('sw-color')) {
      var f = t.closest('.field');
      sync(f, t.closest('.frame'), norm(t.value), t.dataset.role);
    } else if (t.classList.contains('hexin')) {
      var hex = norm(t.value);
      if (hex !== t.value) t.value = hex;
      if (hex.length === 6) {
        var f2 = t.closest('.field');
        sync(f2, t.closest('.frame'), hex, t.dataset.role);
      }
    }
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var sw = e.target.closest('.swrow .sw');
    if (!sw || sw.classList.contains('sw-custom')) return;
    var field = sw.closest('.field');
    if (!field) return;
    var role = (field.querySelector('.hexin') || {}).dataset ? field.querySelector('.hexin').dataset.role : null;
    sync(field, sw.closest('.frame'), norm(sw.dataset.hex), role);
  });
})();
