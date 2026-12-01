const vscode = require('vscode');

function activate(context) {
  context.subscriptions.push(vscode.commands.registerCommand('jsonTable.open', () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return vscode.window.showWarningMessage('Open a JSON file first.');
    const doc = editor.document;
    const name = doc.fileName.split(/[\\/]/).pop();
    const panel = vscode.window.createWebviewPanel('jsonTable', `Table: ${name}`,
      vscode.ViewColumn.Active, { enableScripts: true, retainContextWhenHidden: true });
    panel.webview.html = html();
    const send = () => panel.webview.postMessage({ text: doc.getText() });
    send();
    const sub = vscode.workspace.onDidChangeTextDocument(e => { if (e.document === doc) send(); });
    const msg = panel.webview.onDidReceiveMessage(m => { if (m === 'ready') send(); });
    panel.onDidDispose(() => { sub.dispose(); msg.dispose(); });
  }));
}

function html() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:var(--vscode-font-family);font-size:13px;color:var(--vscode-foreground);padding:8px}
#path span{cursor:pointer;color:var(--vscode-textLink-foreground)}#path span:hover{text-decoration:underline}
#path{margin-bottom:8px}select{background:var(--vscode-dropdown-background);color:var(--vscode-dropdown-foreground);border:1px solid var(--vscode-dropdown-border,#555);padding:2px}#fp input[type=text]{width:100%;box-sizing:border-box;margin-bottom:6px;background:var(--vscode-input-background);color:var(--vscode-input-foreground);border:1px solid var(--vscode-input-border,#555);padding:3px 6px}
table{border-collapse:collapse}th,td{border:1px solid var(--vscode-panel-border,#444);padding:3px 8px;white-space:nowrap}
thead{position:sticky;top:0;z-index:1}th{background:var(--vscode-editor-lineHighlightBackground,#333);cursor:pointer}
th[draggable]{cursor:grab}.grip{opacity:.5}.clabel{text-align:right;font-style:italic}.hint{opacity:.6;margin:4px 0}
th.src{opacity:.4}body.dragging th[data-zone]:not(.src){outline:2px dashed var(--vscode-focusBorder,#0af);outline-offset:-3px}
th.over{background:var(--vscode-list-activeSelectionBackground,#04395e)!important;color:var(--vscode-list-activeSelectionForeground,#fff)}
th .sa{display:inline-flex;flex-direction:column;vertical-align:middle;margin-left:5px;font-size:8px;line-height:8px}
.sa i{font-style:normal;opacity:.3;cursor:pointer;padding:0 2px}.sa i:hover{opacity:.7}.sa i.on{opacity:1;color:var(--vscode-focusBorder,#0af)}
th .fb{display:inline-block;vertical-align:middle;margin-left:4px;opacity:.3;cursor:pointer;padding:0 2px}th .fb:hover{opacity:.7}th .fb.on{opacity:1;color:var(--vscode-focusBorder,#0af)}
#fp{position:fixed;z-index:10;min-width:180px;max-width:320px;padding:8px;background:var(--vscode-editorWidget-background,#252526);color:var(--vscode-editorWidget-foreground,inherit);border:1px solid var(--vscode-editorWidget-border,#555);box-shadow:0 2px 8px rgba(0,0,0,.4);font-weight:normal}
#fp .list{max-height:240px;overflow:auto;margin:4px 0;border-top:1px solid var(--vscode-panel-border,#444);padding-top:4px}#fp label{display:block;white-space:nowrap;cursor:pointer;padding:1px 0}#fp .cnt{opacity:.5;margin-left:4px}
#fp button{margin-top:4px;background:var(--vscode-button-secondaryBackground,#3a3d41);color:var(--vscode-button-secondaryForeground,#fff);border:none;padding:3px 10px;cursor:pointer}
td.num{text-align:right;font-variant-numeric:tabular-nums}td.key{font-weight:600}
.link{cursor:pointer;color:var(--vscode-textLink-foreground)}.err{color:var(--vscode-errorForeground)}
</style></head><body><div id="path"></div><label><input type="checkbox" id="expand" checked> Expand all</label><div id="out"></div><script>
let data, path=[], sortCol=null, asc=true, spread=[], order=[], drag=null, filters={}, base=[];
const $=id=>document.getElementById(id);
const isObj=v=>v&&typeof v==='object';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
window.addEventListener('message',e=>{try{data=JSON.parse(e.data.text);}catch(err){$('out').innerHTML='<p class="err">Invalid JSON:'+esc(err.message)+'</p>';return;}render();});
$('expand').onchange=()=>{sortCol=null;render();};
function cur(){let v=data;for(const k of path){if(!isObj(v)||!(k in v)){path=[];return data;}v=v[k];}return v;}
function cell(v,key){
  if(isObj(v)){const n=Array.isArray(v)?'['+v.length+']':'{'+Object.keys(v).length+'}';return '<td class="link" data-k="'+esc(key)+'">'+n+' ▸</td>';}
  return '<td class="'+(typeof v==='number'?'num':'')+'">'+(v===null?'<i>null</i>':esc(v))+'</td>';
}
const kname=(i,d)=>d>1?'key '+(i+1):'key';
function grp(a,get){const n=a.length?get(a[0]).length:0,rk=[...Array(n)].map(()=>new Map());
  a.forEach(x=>get(x).forEach((v,i)=>{if(!rk[i].has(v))rk[i].set(v,rk[i].size);}));
  return a.map((x,o)=>[x,o]).sort(([x,o],[y,q])=>{const X=get(x),Y=get(y);for(let i=0;i<n;i++){const d=rk[i].get(X[i])-rk[i].get(Y[i]);if(d)return d;}return o-q;}).map(z=>z[0]);}
const arrows=id=>'<span class="sa">'+[[1,'▲','Ascending'],[-1,'▼','Descending']].map(([d,c,t])=>'<i data-s="'+esc(id)+'" data-d="'+d+'" title="'+t+'"'+(sortCol===id&&(asc?1:-1)===d?' class="on"':'')+'>'+c+'</i>').join('')+'</span>';
const cmpv=(x,y)=>{const ex=x==null||x==='',ey=y==null||y==='';if(ex||ey)return ex-ey;const c=typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'ko',{numeric:true});return asc?c:-c;};
const fstr=v=>v===undefined?'(blank)':v===null?'(null)':isObj(v)?'{…}':String(v);
const fval=(r,id)=>id[0]==='#'?fstr(r.keys[+id.slice(1)]):fstr(r.rec[id.slice(1)]);
const fon=id=>filters[id]&&filters[id].size>0;
const fbtn=id=>'<span class="fb'+(fon(id)?' on':'')+'" data-f="'+esc(id)+'" title="Filter"><svg width="10" height="10" viewBox="0 0 16 16"><path d="M1 2h14l-5.5 6.5V14l-3-1.5V8.5z" fill="currentColor"/></svg></span>';
const hint=t=>'<p class="hint">'+t+'</p>';
function render(){
  const p=['(root)',...path];
  $('path').innerHTML=p.map((k,i)=>'<span data-i="'+i+'">'+esc(k)+'</span>').join(' › ');
  const v=cur();
  if(!isObj(v)){$('out').innerHTML='<p>'+esc(v)+'</p>';return;}
  const isRec=r=>isObj(r)&&!Array.isArray(r);
  const leafy=r=>isRec(r)&&Object.values(r).every(x=>!isObj(x));
  let rows=[];
  const flat=(o,keys)=>{for(const [k,r] of Object.entries(o)){const ks=[...keys,k];
    if(isObj(r)&&!leafy(r)&&Object.keys(r).length)flat(r,ks);else rows.push({keys:ks,rec:isRec(r)?r:{value:r},wrap:!isRec(r)});}};
  if(!leafy(v))flat(v,[]);
  const fd=Math.max(1,...rows.map(r=>r.keys.length));
  spread=spread.filter(i=>i<fd&&fd>1);if(order.length!==fd)order=[...Array(fd).keys()];
  if(!($('expand').checked||spread.length)||leafy(v))
    rows=Object.entries(v).map(([k,r])=>({keys:[k],rec:isRec(r)?r:{value:r},wrap:!isRec(r)}));
  const depth=Math.max(1,...rows.map(r=>r.keys.length));
  const cols=[];rows.forEach(({rec})=>Object.keys(rec).forEach(c=>{if(!cols.includes(c))cols.push(c);}));
  base=rows;const total=rows.length;
  rows=rows.filter(r=>Object.keys(filters).every(id=>!fon(id)||!filters[id].has(fval(r,id))));
  const shown=n=>n+' rows'+(rows.length<total?' · filter on — <span class="link" data-fx="1">clear all filters</span>':'');
  if(spread.length)return renderPivot(rows,depth,cols.length,shown);
  const ord=depth>1?order:[0];
  if(sortCol===null&&ord.some((x,i)=>x!==i))rows=grp(rows,r=>ord.map(i=>r.keys[i]??''));
  if(sortCol!==null){const g=r=>sortCol.startsWith('#')?r.keys[+sortCol.slice(1)]:r.rec[sortCol.slice(1)];
    rows.sort((a,b)=>cmpv(g(a),g(b)));}
  const th=(id,label,extra)=>'<th data-c="'+esc(id)+'"'+extra+'>'+label+arrows(id)+fbtn(id)+'</th>';
  let h=(depth>1?hint('Tip: drag a <b>⠿ key</b> header sideways to reorder, or onto the value headers on the right to spread it into columns.'):'')+'<table><thead><tr>';
  for(const i of ord)h+=depth>1?th('#'+i,'<span class="grip">⠿</span> '+kname(i,depth),' draggable="true" data-dk="'+i+'" data-zone="r"'):th('#0','key','');
  h+=cols.map(c=>th('$'+c,esc(c),' data-zone="c"')).join('')+'</tr></thead>';
  for(const r of rows){
    h+='<tr>';for(const i of ord)h+='<td class="key">'+esc(r.keys[i]??'')+'</td>';
    h+=cols.map(c=>c in r.rec?cell(r.rec[c],JSON.stringify(r.wrap?r.keys:[...r.keys,c])):'<td></td>').join('');
    h+='</tr>';
  }
  $('out').innerHTML=h+'</table><p class="hint">'+shown(rows.length)+'</p>';
}
function renderPivot(rows,depth,nf,shown){
  const FIELD=depth,pr=order.filter(i=>!spread.includes(i)),pc=nf>1?[...spread,FIELD]:[...spread];
  const facts=[];
  rows.forEach(r=>Object.entries(r.rec).forEach(([fl,v])=>facts.push({d:[...Array(depth)].map((_,i)=>r.keys[i]??'').concat(fl),v,k:r.wrap?r.keys:[...r.keys,fl]})));
  const uniq=ix=>{const m=new Map();facts.forEach(x=>{const t=ix.map(i=>x.d[i]);m.set(JSON.stringify(t),t);});return m.size?[...m.values()]:[[]];};
  const R=grp(uniq(pr),t=>t),C=grp(uniq(pc),t=>t),M=new Map(),id=(r,c)=>JSON.stringify([r,c]);
  facts.forEach(x=>M.set(id(pr.map(i=>x.d[i]),pc.map(i=>x.d[i])),x));
  const rc=Math.max(1,pr.length);
  if(sortCol&&/^[#c][0-9]+$/.test(sortCol)){const n=+sortCol.slice(1),g=sortCol[0]==='#'?(r=>r[pr.indexOf(n)]):(r=>{const x=M.get(id(r,C[n]));return x?x.v:undefined;});
    if(sortCol[0]==='c'?n<C.length:pr.includes(n))R.sort((a,b)=>cmpv(g(a),g(b)));}
  const rowHeads=()=>pr.length?pr.map(i=>'<th draggable="true" data-dk="'+i+'" data-zone="r"><span class="grip">⠿</span> '+kname(i,depth)+arrows('#'+i)+fbtn('#'+i)+'</th>').join(''):'<th data-zone="r"></th>';
  let h=hint('Drag <b>⠿</b> headers to reorder or move them between rows (left) and columns (top). Drop a <b>⠿ key →</b> label on the left headers to fold it back.')+'<table><thead>';
  pc.forEach((dim,j)=>{
    const isField=dim===FIELD;
    h+='<tr>'+(isField?rowHeads():'<th colspan="'+rc+'" class="clabel" draggable="true" data-ck="'+dim+'" data-zone="c"><span class="grip">⠿</span> '+kname(dim,depth)+' →'+fbtn('#'+dim)+'</th>');
    for(let k=0;k<C.length;){let n=1;const pre=JSON.stringify(C[k].slice(0,j+1));
      while(k+n<C.length&&JSON.stringify(C[k+n].slice(0,j+1))===pre)n++;
      h+='<th colspan="'+n+'" data-zone="c">'+esc(C[k][j])+(j===pc.length-1?arrows('c'+k):'')+'</th>';k+=n;}
    h+='</tr>';
  });
  if(pc[pc.length-1]!==FIELD)h+='<tr>'+rowHeads()+'<th colspan="'+C.length+'" data-zone="c"></th></tr>';
  h+='</thead>';
  R.forEach((r,ri)=>{
    h+='<tr>';
    for(let i=0;i<rc;i++){const same=ri>0&&JSON.stringify(R[ri-1].slice(0,i+1))===JSON.stringify(r.slice(0,i+1));h+='<td class="key">'+(same?'':esc(r[i]??''))+'</td>';}
    C.forEach(c=>{const x=M.get(id(r,c));h+=x?cell(x.v,JSON.stringify(x.k)):'<td></td>';});
    h+='</tr>';
  });
  $('out').innerHTML=h+'</table><p class="hint">'+shown(R.length)+'</p>';
}
acquireVsCodeApi().postMessage('ready');
const endDrag=()=>{drag=null;document.body.classList.remove('dragging');document.querySelectorAll('.over,.src').forEach(x=>x.classList.remove('over','src'));};
function move(i,toCols,before){spread=spread.filter(x=>x!==i);
  const a=toCols?spread:(order=order.filter(x=>x!==i),order),p=before==null?-1:a.indexOf(before);if(p<0)a.push(i);else a.splice(p,0,i);sortCol=null;render();}
document.addEventListener('dragstart',e=>{const t=e.target.closest&&e.target.closest('[data-dk],[data-ck]');if(!t)return;
  drag={i:+(t.dataset.dk??t.dataset.ck),el:t};t.classList.add('src');
  e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','');document.body.classList.add('dragging');});
document.addEventListener('dragover',e=>{const z=e.target.closest&&e.target.closest('[data-zone]');
  document.querySelectorAll('.over').forEach(x=>x!==z&&x.classList.remove('over'));
  if(drag&&z&&z!==drag.el){e.preventDefault();z.classList.add('over');}});
document.addEventListener('dragend',endDrag);
document.addEventListener('drop',e=>{const z=e.target.closest&&e.target.closest('[data-zone]');if(!drag||!z||z===drag.el)return;e.preventDefault();
  const i=drag.i;endDrag();
  if(z.dataset.dk!==undefined)move(i,false,+z.dataset.dk);
  else if(z.dataset.ck!==undefined)move(i,true,+z.dataset.ck);
  else move(i,z.dataset.zone==='c',null);});
function closeFP(){const x=$('fp');if(x)x.remove();}
function openFP(id,anchor){
  closeFP();
  const cnt=new Map();base.forEach(r=>{const v=fval(r,id);cnt.set(v,(cnt.get(v)||0)+1);});
  let vals=[...cnt.keys()];
  if(base.every(r=>{const v=id[0]==='#'?r.keys[+id.slice(1)]:r.rec[id.slice(1)];return v===undefined||typeof v==='number';}))
    vals.sort((a,b)=>(a==='(blank)')-(b==='(blank)')||Number(a)-Number(b));
  const ex=filters[id]||new Set();
  const d=document.createElement('div');d.id='fp';
  d.innerHTML='<input type="text" placeholder="Search…"><label><input type="checkbox" class="all"> <b>(Select all)</b></label><div class="list">'+
    vals.map(v=>'<label><input type="checkbox" data-v="'+esc(v)+'"'+(ex.has(v)?'':' checked')+'> '+esc(v)+'<span class="cnt">'+cnt.get(v)+'</span></label>').join('')+
    '</div><button class="clr">Clear filter</button>';
  document.body.appendChild(d);
  const rc=anchor.getBoundingClientRect();
  d.style.left=Math.max(4,Math.min(rc.left,innerWidth-d.offsetWidth-4))+'px';d.style.top=(rc.bottom+4)+'px';
  const boxes=()=>[...d.querySelectorAll('.list input')],vis=()=>boxes().filter(b=>b.parentNode.style.display!=='none');
  const sync=()=>{const v=vis();const all=d.querySelector('.all');all.checked=v.length>0&&v.every(b=>b.checked);all.indeterminate=!all.checked&&v.some(b=>b.checked);};
  const apply=()=>{filters[id]=new Set(boxes().filter(b=>!b.checked).map(b=>b.dataset.v));sync();render();};
  const before=new Map(boxes().map(b=>[b,b.checked]));
  d.querySelector('input[type=text]').oninput=e=>{const q=e.target.value.toLowerCase();
    boxes().forEach(b=>{const m=b.dataset.v.toLowerCase().includes(q);b.parentNode.style.display=m?'':'none';b.checked=q?m:before.get(b);});apply();};
  d.querySelector('.all').onchange=e=>{vis().forEach(b=>b.checked=e.target.checked);apply();};
  d.querySelector('.list').onchange=apply;
  d.querySelector('.clr').onclick=()=>{delete filters[id];closeFP();render();};
  sync();d.querySelector('input[type=text]').focus();
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeFP();});
document.addEventListener('click',e=>{
  if(e.target.closest&&e.target.closest('#fp'))return;
  const fb=e.target.closest&&e.target.closest('[data-f]');
  if(fb){const open=$('fp')&&$('fp').dataset.id===fb.dataset.f;closeFP();if(!open){openFP(fb.dataset.f,fb);$('fp').dataset.id=fb.dataset.f;}return;}
  closeFP();
  if(e.target.dataset&&e.target.dataset.fx){filters={};render();return;}
  const t=(e.target.closest&&e.target.closest('[data-s],[data-i],[data-k],[data-c]'))||e.target;
  if(t.dataset.s!==undefined){const d=+t.dataset.d;if(sortCol===t.dataset.s&&(asc?1:-1)===d)sortCol=null;else{sortCol=t.dataset.s;asc=d===1;}render();return;}
  if(t.dataset.i!==undefined){path=path.slice(0,+t.dataset.i);sortCol=null;spread=[];order=[];filters={};render();}
  else if(t.dataset.k!==undefined){path.push(...JSON.parse(t.dataset.k));sortCol=null;spread=[];order=[];filters={};render();}
  else if(t.dataset.c!==undefined){if(sortCol===t.dataset.c)asc=!asc;else{sortCol=t.dataset.c;asc=true;}render();}
});
</script></body></html>`;
}

module.exports = { activate, deactivate() {} };
