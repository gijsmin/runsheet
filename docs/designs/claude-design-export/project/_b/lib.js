// Eval'd inside run_script. Requires `sidebar`, `artSel`, `artPlain` in scope.
var I = {
  chev:'<svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 1.5L6 4.5L3 7.5"/></svg>',
  eye:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1.5 8s2.6-4.2 6.5-4.2S14.5 8 14.5 8s-2.6 4.2-6.5 4.2S1.5 8 1.5 8Z"/><circle cx="8" cy="8" r="1.9"/></svg>',
  gear:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="2"/><path d="M8 1.8v1.6M8 12.6v1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M1.8 8h1.6M12.6 8h1.6M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1"/></svg>',
  archive:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="3.5" width="11" height="2.6" rx="0.6"/><path d="M3.6 6.1V12a1 1 0 0 0 1 1h6.8a1 1 0 0 0 1-1V6.1M6.5 8.8h3"/></svg>',
  kebab:'<svg width="13" height="13" viewBox="0 0 12 12" fill="currentColor"><circle cx="2.5" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="9.5" cy="6" r="1.1"/></svg>',
  back:'<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3l-4 4 4 4"/></svg>',
  info:'<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="7" cy="7" r="5.2"/><path d="M7 6.2v4M7 4.4v.01" stroke-linecap="round"/></svg>',
  lock:'<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="3" y="6.2" width="8" height="6" rx="1.2"/><path d="M4.8 6.2V4.8a2.2 2.2 0 0 1 4.4 0v1.4"/></svg>',
  render:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v3M8 11v3M2 8h3M11 8h3M4.3 4.3l2 2M9.7 9.7l2 2M11.7 4.3l-2 2M6.3 9.7l-2 2"/></svg>',
  check:'<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5l2.2 2.2L8.2 2.6"/></svg>',
  search:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="7" cy="7" r="4.2"/><path d="M10.2 10.2L13.5 13.5" stroke-linecap="round"/></svg>',
  plus:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>',
  menu:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2.5 4h11M2.5 8h11M2.5 12h11"/></svg>',
  bolt:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M8.5 1.5 3.5 9h4l-.5 5.5L12.5 7h-4l0-5.5Z"/></svg>',
};
function ic(svg){ return svg.replace('<svg ','<svg width="13" height="13" '); }
var CK = '<span class="ck">'+I.check+'</span>';
function sw(color,on,light,hideck){ return '<span class="sw'+(light?' light':'')+(on?' on':'')+'" data-hex="'+color+'" style="background:'+color+';">'+(on&&!hideck?CK:'')+'</span>'; }
function customSw(role,hex){ return '<label class="sw sw-custom" title="Custom HEX"><input type="color" class="sw-color" data-role="'+role+'" value="'+hex+'"><span class="plus">+</span></label>'; }
function hexField(label,role,hex,light,swatches){ return '<div class="field"><span class="flab">'+label+' <span class="grow"></span><span class="hexwrap"><span class="hash">#</span><input class="hexin" data-role="'+role+'" value="'+hex.replace('#','')+'" maxlength="6" spellcheck="false" aria-label="'+label+' hex"></span></span><div class="swrow">'+swatches+customSw(role,hex)+'</div></div>'; }

function toolbar(o){o=o||{};var bt=o.blockType||'Paragraph';return ''+
'<div class="toolbar">'+
'<button class="block-select"><span>'+bt+'</span><span class="ch"><svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 4l2 2 2-2"/></svg></span></button>'+
'<span class="tb-divider"></span>'+
'<button class="tb-btn on" aria-label="Bold"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 3h4.2a2.4 2.4 0 0 1 0 4.8H5V3Z" stroke-linejoin="round"/><path d="M5 7.8h4.8a2.6 2.6 0 0 1 0 5.2H5V7.8Z" stroke-linejoin="round"/></svg></button>'+
'<button class="tb-btn" aria-label="Italic"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M10.5 3H7M9 13H5.5M9.2 3 6.8 13"/></svg></button>'+
'<button class="tb-btn" aria-label="Underline"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4.5 2.8v4.4a3.5 3.5 0 0 0 7 0V2.8M3.5 13.5h9"/></svg></button>'+
'<span class="tb-divider"></span>'+
'<button class="tb-btn" aria-label="Bullet list"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 4h7M6 8h7M6 12h7"/><circle cx="3" cy="4" r="1.1" fill="currentColor" stroke="none"/><circle cx="3" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="3" cy="12" r="1.1" fill="currentColor" stroke="none"/></svg></button>'+
'<button class="tb-btn" aria-label="Ordered list"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6.5 4h7M6.5 8h7M6.5 12h7"/></svg></button>'+
'<button class="tb-btn" aria-label="Link"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6.5 9.5 9.5 6.5M7 4.5l.8-.8a2.3 2.3 0 0 1 3.3 3.3l-.8.8M9 11.5l-.8.8a2.3 2.3 0 0 1-3.3-3.3l.8-.8"/></svg></button>'+
'<button class="tb-btn" aria-label="Image"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.5" y="3" width="11" height="10" rx="1.5"/><circle cx="6" cy="6.5" r="1.2"/><path d="m3.5 12 3-3 2.2 2 2-1.6 1.8 1.6" stroke-linejoin="round"/></svg></button>'+
'<span class="tb-divider"></span>'+
'<button class="insert-btn'+(o.insertOn?' on':'')+'">'+I.plus+'Insert <span class="kbd">/</span></button>'+
'<button class="var-btn'+(o.varOn?' on':'')+'" title="Variables store now and resolve with the rendering layer"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M5.5 3C4 3 3.5 4.5 3.5 6.5S4 10 4 8 5.5 5 5.5 5M10.5 13c1.5 0 2-1.5 2-3.5S12 6 12 8s-1.5 3-1.5 3M6 6l4 4M10 6l-4 4"/></svg>Variable</button>'+
'<span class="tb-spacer"></span>'+
'<button class="tb-btn" aria-label="Undo"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5H9.5a3.5 3.5 0 0 1 0 7H6M5 5l2.2-2M5 5l2.2 2"/></svg></button>'+
'<button class="tb-btn" aria-label="Redo" disabled><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5H6.5a3.5 3.5 0 0 0 0 7H10M11 5 8.8 3M11 5 8.8 7"/></svg></button>'+
'</div>';}

function topbar(o){o=o||{};var dot=o.saved?'<span class="savedot"><i class="d"></i>Saved</span>':'<span class="savedot unsaved"><i class="d"></i>Unsaved changes</span>';return ''+
'<div class="ed-topbar"><div class="crumbs"><span class="crumb">Templates</span><span class="crumb-sep">'+I.chev+'</span><span class="crumb active">Briefing pages</span></div><span class="grow"></span>'+
'<div class="actions">'+dot+'<button class="btn sm">'+ic(I.eye)+'Preview</button><button class="btn sm'+(o.propsOn?' on':'')+'">'+ic(I.gear)+'Properties</button><button class="btn sm danger">'+ic(I.archive)+'Archive</button><button class="icon-btn" aria-label="More actions">'+I.kebab+'</button></div></div>';}

function idhead(o){o=o||{};var cue=o.saved?'<span class="quiet"><i class="d"></i>All changes saved</span>':'<span class="quiet"><i class="d"></i>Editing — unsaved</span>';return ''+
'<div class="idhead"><span class="tpl-ico"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 2.5h6l3 3v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" stroke-linejoin="round"/><path d="M9 2.5v3h3M5 8.5h6M5 11h4" stroke-linecap="round"/></svg></span>'+
'<div class="meta"><div class="nm-row"><span class="nm">Arrival &amp; access briefing</span><span class="sbadge"><i class="sw"></i>Active</span><span class="tpl-lock">'+I.lock+'Type locked</span></div>'+
'<div class="state-strip"><span class="tbadge"><i class="tdot"></i>Briefing page</span><span class="dot">·</span>'+cue+'</div></div></div>';}

function savebar(o){o=o||{};if(o.saved)return '<div class="savebar"><div class="left"><span class="dirty" style="color:var(--text-muted);"><i class="d" style="background:var(--text-quiet);"></i>No unsaved changes</span><span class="sub">Template content saved as structured JSON</span></div><div class="right"><button class="btn ghost" disabled style="opacity:.5;">Cancel</button><button class="btn" disabled style="opacity:.6;">Save changes</button></div></div>';
return '<div class="savebar"><div class="left"><span class="dirty"><i class="d"></i>Unsaved changes</span><span class="sub">Template content saved as structured JSON</span></div><div class="right"><button class="btn ghost">Cancel</button><button class="btn primary">Save changes</button></div></div>';}

function props(o){o=o||{};var tab=o.tab||'styles';
var styles='<div class="tabpane pane-styles">'+
'<div class="layernote">'+I.info+'<span>These styles change only the <b>rendered attendee page</b> — never the editor, sidebar, or panels.</span></div>'+
'<div class="dsec"><div class="sh">Template type</div><div class="seg"><button>Email</button><button>Order portal</button><button class="on"><span class="sd" style="background:var(--tpl-briefing);"></span>Briefing</button></div>'+(o.locked?'<div class="field" style="margin-top:9px;"><span class="fhelp">Locked — this template is referenced by 2 guestlists.</span></div>':'')+'</div>'+
'<div class="dsec"><div class="sh">Surfaces</div>'+
hexField('Page background','pagebg','#F4F3EF',1, sw('#F4F3EF',1,1)+sw('#FFFFFF',0,1)+sw('#EDE9E1',0,1)+sw('#1C1C22'))+
hexField('Content background','contentbg','#FFFFFF',1, sw('#FFFFFF',1,1)+sw('#FBFAF8',0,1)+sw('#F4F1EB',0,1)+sw('#202028'))+
'</div>'+
'<div class="dsec"><div class="sh">Colors</div>'+
hexField('Accent color','accent','#1E5C7E',0, sw('#1E5C7E',1)+sw('#5E6AD2')+sw('#9C2B49')+sw('#15824B')+sw('#B65F35'))+
hexField('Text color','text','#2C2C2E',0, sw('#2C2C2E',1)+sw('#1C1C1D')+sw('#3A3A52')+sw('#5E5E5E',0,1))+
hexField('Muted text','muted','#6B6B70',0, sw('#6B6B70',1)+sw('#8A8A8A',0,1)+sw('#9C9C9C',0,1))+
hexField('Border color','border','#E7E4DD',1, sw('#E7E4DD',1,1)+sw('#DAD6CD',0,1)+sw('#C9C4B8',0,1))+
'</div>'+
'<div class="dsec"><div class="sh">Layout</div>'+
'<div class="field"><span class="flab">Card radius <span class="grow"></span><span class="fval">14px</span></span><input class="slider" type="range" min="0" max="24" value="14"><div class="ticks"><span>square</span><span>rounded</span></div></div>'+
'<div class="field"><span class="flab">Content width <span class="grow"></span><span class="fval">720px</span></span><input class="slider" type="range" min="560" max="900" value="720"><div class="ticks"><span>narrow</span><span>wide</span></div></div>'+
'<div class="field"><span class="flab">Padding <span class="grow"></span><span class="fval">Comfortable</span></span><input class="slider" type="range" min="0" max="2" value="1"><div class="ticks"><span>compact</span><span>cozy</span><span>roomy</span></div></div></div>'+
'<div class="dsec"><div class="sh">Visibility</div>'+
'<div class="switch-row"><div class="sl"><div class="t">Show header</div><div class="h">Event avatar, name, date and location.</div></div><span class="switch on"></span></div>'+
'<div class="switch-row"><div class="sl"><div class="t">Show footer</div><div class="h">Organizer contact line at the foot of the page.</div></div><span class="switch"></span></div></div>'+
'<div class="dsec"><div class="sh">Button style</div><div class="seg"><button class="on">Solid</button><button>Soft</button><button>Outline</button></div></div>'+
'</div>';
function colRow(nm,src,on){return '<div class="col'+(on?' on':'')+'"><span class="ck">'+(on?I.check:'')+'</span><span class="nm">'+nm+'</span><span class="src">'+src+'</span><span class="grip"><svg width="9" height="13" viewBox="0 0 9 13" fill="currentColor"><circle cx="2" cy="2" r="1.05"/><circle cx="7" cy="2" r="1.05"/><circle cx="2" cy="6.5" r="1.05"/><circle cx="7" cy="6.5" r="1.05"/><circle cx="2" cy="11" r="1.05"/><circle cx="7" cy="11" r="1.05"/></svg></span></div>';}
var block='<div class="tabpane pane-block">'+
'<div class="bprops-head"><span class="bc"><span class="back">'+I.back+'Template styles</span><span class="sep">'+I.chev+'</span><span class="cur">Attendee table</span></span></div>'+
'<div class="bprops-id"><span class="ico"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.2" y="3.2" width="11.6" height="9.6" rx="1.4"/><path d="M2.2 6.4h11.6M6.4 6.4v6.4"/></svg></span><div class="m"><div class="t">Attendee table<span class="avail">'+I.render+'Requires rendering</span></div><div class="d">A live list of attendees, resolved when the page is viewed.</div></div></div>'+
'<div class="dsec"><div class="sh">Source</div><div class="mapkey"><span class="k">source</span><span class="grow"></span>Guestlist attendees</div><div class="field" style="margin-top:8px;"><span class="fhelp">Rows are filled from the guestlist that selects this briefing.</span></div></div>'+
'<div class="dsec"><div class="sh">Render mode</div><div class="mapkey"><span class="k">mode</span><span class="grow"></span>One row per attendee</div></div>'+
'<div class="dsec"><div class="sh">Columns</div><div class="cols">'+colRow('Name','attendee.fullName',1)+colRow('Email','attendee.email',1)+colRow('Company','attendee.company',0)+colRow('Status','attendee.accreditationStatus',1)+colRow('Assigned items','attendee.assignedItems',0)+'</div></div>'+
'<div class="dsec"><div class="sh">Sorting</div><div class="mapkey"><span class="k">sort</span><span class="grow"></span>Name · A–Z</div></div>'+
'<div class="dsec"><div class="sh">Empty state</div><div class="mapkey"><span class="k">empty</span><span class="grow"></span>Hide block if no attendees</div><div class="field" style="margin-top:8px;"><span class="fhelp">Only attendees linked to the selected guestlist are shown.</span></div></div>'+
'<div class="dsec"><div class="availbar">'+I.render+'<span>This block renders attendee data at view time. The editor stores the column choices; rows resolve when an attendee opens the page.</span></div><div style="margin-top:12px;"><button class="btn sm block danger"><svg width="11" height="11" viewBox="0 0 9 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 1.5l6 6M7.5 1.5l-6 6"/></svg>Remove block</button></div></div>'+
'</div>';
var cls=o.drawer?' drawer':'';
return '<aside class="props'+cls+'" data-tab="'+tab+'"><div class="props-head"><span class="t">Properties</span><button class="close" aria-label="Close properties"><svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M1.5 1.5l6 6M7.5 1.5l-6 6"/></svg></button></div>'+
'<div class="props-tabs"><span class="ptab for-styles">Template styles</span><span class="ptab for-block">Selected block <span class="seldot"></span></span></div>'+
'<div class="props-body">'+styles+block+'</div></aside>';}

function canvasWrap(art,o){o=o||{};var right=o.right||'briefing';var label=o.label||'Briefing page · Render preview · 720px';return '<div class="canvas'+(o.preview?' preview':'')+'"><div class="canvas-label"><span>'+label+'</span><span class="ln"></span><span>'+right+'</span></div>'+art+'</div>';}

function previewHeader(){return '<div class="prevhead"><button class="back">'+I.back+'Back to editor</button><div class="pmeta"><div class="pt">Arrival &amp; access briefing</div><div class="ps">Preview · how attendees will see this page</div></div><span class="grow" style="flex:1;"></span><span class="pchip">'+I.render+'Dynamic data resolves at view time</span></div>';}

function lockbar(){return '<div class="lockbar">'+I.lock+'<span><b>Template locked for editing.</b> Type and structure are referenced by 2 guestlists. Detach references or duplicate the template to make structural changes.</span></div>';}

// insert popover
function iav(kind,label){return '<span class="iav '+kind+'">'+label+'</span>';}
function insItem(o){return '<div class="ins-item'+(o.sel?' sel':'')+(o.dis?' disabled':'')+'"><span class="ico">'+o.icon+'</span><span class="nm"><span class="t">'+o.t+'</span><span class="d">'+o.d+'</span></span>'+(o.av||'')+'</div>';}
function insertMenu(o){o=o||{};
var I_text='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 4h8M8 4v8M6 12h4"/></svg>';
var I_head='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 3v10M11 3v10M4 8h7"/></svg>';
var I_call='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M8 2 14.5 13.5h-13L8 2Z" stroke-linejoin="round"/><path d="M8 6.5v3.2M8 11.6v.01" stroke-linecap="round"/></svg>';
var I_btn='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="5.5" width="12" height="5" rx="2.5"/></svg>';
var I_div='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2.5 8h11"/></svg>';
var I_img='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.5" y="3" width="11" height="10" rx="1.5"/><circle cx="6" cy="6.5" r="1.2"/><path d="m3.5 12 3-3 2.2 2 2-1.6 1.8 1.6" stroke-linejoin="round"/></svg>';
var I_file='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 2.5h5l3 3v8H4Z" stroke-linejoin="round"/><path d="M9 2.5v3h3M8 8v4M6 10l2 2 2-2" stroke-linecap="round"/></svg>';
var I_map='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M8 14s5-4 5-8a5 5 0 0 0-10 0c0 4 5 8 5 8Z" stroke-linejoin="round"/><circle cx="8" cy="6" r="1.7"/></svg>';
var I_tbl='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.2" y="3.2" width="11.6" height="9.6" rx="1.4"/><path d="M2.2 6.4h11.6M6.4 6.4v6.4"/></svg>';
var I_qr='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2.5" y="2.5" width="4" height="4"/><rect x="9.5" y="2.5" width="4" height="4"/><rect x="2.5" y="9.5" width="4" height="4"/><path d="M9.5 9.5h1.5v1.5M13 9.5v4M9.5 13h2"/></svg>';
var basic=[insItem({icon:I_text,t:'Text',d:'Paragraph of body copy',av:iav('now','Now'),sel:true}),insItem({icon:I_head,t:'Heading',d:'Section title',av:iav('now','Now')}),insItem({icon:I_call,t:'Callout',d:'Highlighted note',av:iav('now','Now')}),insItem({icon:I_btn,t:'Button',d:'Link styled as a button',av:iav('now','Now')}),insItem({icon:I_div,t:'Divider',d:'Horizontal rule',av:iav('now','Now')})];
var media=[insItem({icon:I_img,t:'Image',d:'Upload a template image',av:iav('now','Now')}),insItem({icon:I_file,t:'File download',d:'Attach a downloadable file',av:iav('now','Now')}),insItem({icon:I_map,t:'Map link',d:'Link to a location',av:iav('now','Now')})];
var portal=o.portal;
var smart=[insItem({icon:I_tbl,t:'Attendee table',d:'One row per attendee on the guestlist',av:iav('render','Requires rendering')}),
insItem({icon:I_tbl,t:'Assigned items',d:'Items issued to the attendee',av:iav('render','Requires rendering')}),
insItem({icon:I_qr,t:'Credential summary',d:'Accreditation status & area',av:iav('render','Requires rendering')}),
insItem({icon:I_file,t:'Order summary',d:portal?'Line items & totals':'Only on order portal templates',av:portal?iav('render','Requires rendering'):iav('na','Not available'),dis:!portal}),
insItem({icon:I_qr,t:'QR code',d:'Scannable entry credential',av:iav('future','Future'),dis:true}),
insItem({icon:I_tbl,t:'Check-in status',d:'Live arrival state',av:iav('future','Future'),dis:true})];
return '<div class="popover" style="'+(o.style||'top:140px;left:300px;')+'">'+
'<div class="pop-search">'+I.search+'<span class="ph">Search blocks…</span><span class="kbd">/</span></div>'+
'<div class="pop-body">'+
'<div class="pop-ghead">Basic content<span class="gc">5 · available now</span></div>'+basic.join('')+
'<div class="pop-ghead">Media<span class="gc">3 · available now</span></div>'+media.join('')+
'<div class="pop-ghead">Smart blocks<span class="gc">'+(portal?'order portal':'briefing page')+'</span></div>'+smart.join('')+
'</div>'+
'<div class="pop-foot">'+I.info+'<span>Smart blocks store their config now and resolve dynamic data with the rendering layer. Blocks are scoped to the selected template type.</span></div>'+
'</div>';}

// variable picker popover
function vpVar(cls,nm,key){return '<div class="vp-var"><span class="dot" style="background:var(--var-'+cls+');"></span><span class="nm">'+nm+'</span><span class="key">'+key+'</span></div>';}
function varPicker(o){o=o||{};return '<div class="popover" style="'+(o.style||'top:140px;left:430px;')+'width:300px;">'+
'<div class="pop-search">'+I.search+'<span class="ph">Search variables…</span></div>'+
'<div class="vp-cats"><span class="vp-cat on">Event</span><span class="vp-cat">Guestlist</span><span class="vp-cat">Attendee</span><span class="vp-cat">Order</span><span class="vp-cat">Organization</span></div>'+
'<div class="pop-body">'+
'<div class="pop-ghead">Event</div>'+vpVar('event','Event name','event.name')+vpVar('event','Event date','event.date')+vpVar('event','Event contact email','event.contactEmail')+
'<div class="pop-ghead">Guestlist</div>'+vpVar('guestlist','Guestlist name','guestlist.name')+
'<div class="pop-ghead">Attendee</div>'+vpVar('attendee','First name','attendee.firstName')+vpVar('attendee','Email','attendee.email')+vpVar('attendee','Company','attendee.company')+vpVar('attendee','Accreditation status','attendee.accreditationStatus')+
'</div>'+
'<div class="pop-foot">'+I.info+'<span>Variables are stored as tokens now; values resolve with the rendering layer when the page is viewed.</span></div>'+
'</div>';}

function emptyState(){return '<div class="empty"><span class="eico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 3.5h9l5 5v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" stroke-linejoin="round"/><path d="M14 3.5v5h5M8 13h8M8 16.5h6" stroke-linecap="round"/></svg></span><h3>Create your first briefing page</h3><p>Briefing pages tell attendees how to arrive, collect a credential, and reach their area. Start from a blank document or a starter layout — smart blocks resolve attendee data at view time.</p><div class="ebtns"><button class="btn">Start from starter</button><button class="btn primary">'+I.plus+'Blank briefing page</button></div></div>';}

function docCol(parts){return '<div class="doc-col">'+parts.join('')+'</div>';}
function ed(parts){return '<section class="ed">'+parts.join('')+'</section>';}
function shell(main){return '<div class="shell">'+sidebar+'<div class="main">'+main+'</div></div>';}
function ab(label,w,h,inner,cls){return '<div class="dcx-ab"><div class="dcx-ablabel"><span class="grip"><svg width="8" height="12" viewBox="0 0 9 13" fill="currentColor"><circle cx="2" cy="2" r="1.1"/><circle cx="7" cy="2" r="1.1"/><circle cx="2" cy="6.5" r="1.1"/><circle cx="7" cy="6.5" r="1.1"/><circle cx="2" cy="11" r="1.1"/><circle cx="7" cy="11" r="1.1"/></svg></span>'+label+'</div><div class="dcx-card" style="width:'+w+'px;height:'+h+'px;"><div class="frame '+(cls||'')+'">'+inner+'</div></div></div>';}
function sec(title,sub,rowHtml,opt){opt=opt||{};return '<section class="dcx-sec">'+(opt.post||'')+'<div class="dcx-sechead"><div class="t">'+title+'</div><div class="s">'+sub+'</div></div><div class="dcx-row'+(opt.wrap?' wrap':'')+'">'+rowHtml+'</div>'+(opt.extra||'')+'</section>';}
function postit(o){return '<div class="dcx-postit" style="top:'+o.top+'px;'+(o.left!=null?'left:'+o.left+'px;':'right:'+o.right+'px;')+'transform:rotate('+(o.rot||-2)+'deg);'+(o.w?'width:'+o.w+'px;':'')+'">'+o.body+'</div>';}
function note(t,b){return '<div class="dcx-note"><div class="nt"><span class="d"></span>'+t+'</div><div class="nb">'+b+'</div></div>';}
'lib-loaded';
