const vscode = require('vscode');

function activate(context) {
  context.subscriptions.push(vscode.commands.registerCommand('jsonTable.open', () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return vscode.window.showWarningMessage('Open a JSON file first.');
    const doc = editor.document;
    const name = doc.fileName.split(/[\\/]/).pop();
    const panel = vscode.window.createWebviewPanel('jsonTable', `Table: ${name}`,
      vscode.ViewColumn.Beside, { enableScripts: true, retainContextWhenHidden: true });
    panel.webview.html = html();
    const send = () => panel.webview.postMessage({ text: doc.getText() });
    send();
    const sub = vscode.workspace.onDidChangeTextDocument(e => { if (e.document === doc) send(); });
    panel.onDidDispose(() => sub.dispose());
  }));
}

function html() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:var(--vscode-font-family);font-size:13px;color:var(--vscode-foreground);padding:8px}
#path span{cursor:pointer;color:var(--vscode-textLink-foreground)}#path span:hover{text-decoration:underline}
#path{margin-bottom:8px}#filter{margin-bottom:8px;width:240px;background:var(--vscode-input-background);color:var(--vscode-input-foreground);border:1px solid var(--vscode-input-border,#555);padding:3px 6px}
table{border-collapse:collapse}th,td{border:1px solid var(--vscode-panel-border,#444);padding:3px 8px;white-space:nowrap}
th{background:var(--vscode-editor-lineHighlightBackground,#333);position:sticky;top:0;cursor:pointer}
td.num{text-align:right;font-variant-numeric:tabular-nums}td.key{font-weight:600}
.link{cursor:pointer;color:var(--vscode-textLink-foreground)}.err{color:var(--vscode-errorForeground)}
</style></head><body><div id="path"></div><input id="filter" placeholder="Filter rows..."> <label><input type="checkbox" id="expand" checked> Expand all</label><div id="out"></div><script>
let data, path=[], sortCol=null, asc=true;
const $=id=>document.getElementById(id);
const isObj=v=>v&&typeof v==='object';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
window.addEventListener('message',e=>{try{data=JSON.parse(e.data.text);}catch(err){$('out').innerHTML='<p class="err">Invalid JSON:'+esc(err.message)+'</p>';return;}render();});
$('filter').oninput=render;$('expand').onchange=()=>{sortCol=null;render();};
function cur(){let v=data;for(const k of path){if(!isObj(v)||!(k in v)){path=[];return data;}v=v[k];}return v;}
function cell(v,key){
  if(isObj(v)){const n=Array.isArray(v)?'['+v.length+']':'{'+Object.keys(v).length+'}';return '<td class="link" data-k="'+esc(key)+'">'+n+' ▸</td>';}
  return '<td class="'+(typeof v==='number'?'num':'')+'">'+(v===null?'<i>null</i>':esc(v))+'</td>';
}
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
  if($('expand').checked&&!leafy(v))flat(v,[]);
  else rows=Object.entries(v).map(([k,r])=>({keys:[k],rec:isRec(r)?r:{value:r},wrap:!isRec(r)}));
  const depth=Math.max(1,...rows.map(r=>r.keys.length));
  const cols=[];rows.forEach(({rec})=>Object.keys(rec).forEach(c=>{if(!cols.includes(c))cols.push(c);}));
  const f=$('filter').value.toLowerCase();
  if(f)rows=rows.filter(r=>(r.keys.join(' ')+JSON.stringify(r.rec)).toLowerCase().includes(f));
  if(sortCol!==null){const g=r=>sortCol.startsWith('#')?r.keys[+sortCol.slice(1)]:r.rec[sortCol.slice(1)];
    rows.sort((a,b)=>{const x=g(a),y=g(b);const c=typeof x==='number'&&typeof y==='number'?x-y:String(x??'').localeCompare(String(y??''),'ko',{numeric:true});return asc?c:-c;});}
  const th=(id,label)=>'<th data-c="'+esc(id)+'">'+esc(label)+(sortCol===id?(asc?' ▲':' ▼'):'')+'</th>';
  let h='<table><tr>';
  for(let i=0;i<depth;i++)h+=th('#'+i,depth>1?'key '+(i+1):'key');
  h+=cols.map(c=>th('$'+c,c)).join('')+'</tr>';
  for(const r of rows){
    h+='<tr>';for(let i=0;i<depth;i++)h+='<td class="key">'+esc(r.keys[i]??'')+'</td>';
    h+=cols.map(c=>c in r.rec?cell(r.rec[c],JSON.stringify(r.wrap?r.keys:[...r.keys,c])):'<td></td>').join('');
    h+='</tr>';
  }
  $('out').innerHTML=h+'</table><p style="opacity:.6">'+rows.length+' rows</p>';
}
document.addEventListener('click',e=>{
  const t=e.target;
  if(t.dataset.i!==undefined){path=path.slice(0,+t.dataset.i);sortCol=null;render();}
  else if(t.dataset.k!==undefined){path.push(...JSON.parse(t.dataset.k));sortCol=null;$('filter').value='';render();}
  else if(t.dataset.c!==undefined){if(sortCol===t.dataset.c)asc=!asc;else{sortCol=t.dataset.c;asc=true;}render();}
});
</script></body></html>`;
}

module.exports = { activate, deactivate() {} };
