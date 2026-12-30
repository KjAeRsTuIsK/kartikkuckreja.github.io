'use strict';

// Supplement Table 17. Each pair is mean AUROC and F1 in percent.
// Columns run from known to unseen with a latent decoder to all unseen.
const variants=[
  ["Full PairTrace", 97.9, 84.5, 94.5, 82.3, 94.5, 83.4],
  ["Untouched pairs only (baseline)", 98.3, 87.7, 93.6, 80.5, 93.8, 81.9],
  ["Two-layer head with 16 specialists", 97.3, 84.8, 93.7, 80.7, 93.6, 82.2],
  ["Two-layer head alone", 96.9, 87.4, 92.1, 78.6, 92.3, 80.3],
  ["CLIP-L alone", 96.6, 86.3, 89.4, 73.4, 89.9, 76.1],
  ["DINOv3-L alone", 94.8, 85.1, 88.3, 66.3, 89.6, 70.1],
  ["Earlier blocks (12 and 14)", 97.7, 86.5, 93.7, 82.5, 93.2, 82.6],
  ["Later blocks (16 and 20)", 96.3, 88.1, 88.3, 63.0, 88.7, 67.2],
  ["Center features without whitening", 98.1, 89.5, 91.4, 75.7, 91.9, 77.8],
  ["Scale features without rotation", 98.4, 89.8, 91.4, 76.5, 92.1, 79.0],
  ["Keep only the top 256 axes", 97.1, 87.1, 92.1, 63.8, 92.5, 68.0],
  ["Estimate axes from 300 photos", 98.0, 90.1, 90.3, 74.4, 91.5, 77.7],
  ["Pair copies with unrelated photos", 97.6, 89.5, 90.0, 72.4, 90.9, 75.8],
  ["Replace originals with lossless photos", 98.0, 88.8, 91.0, 74.6, 92.0, 77.4],
  ["Remove shallow regenerations", 97.2, 84.9, 93.0, 79.1, 93.3, 80.7],
  ["Include full regenerations", 98.5, 88.2, 93.4, 80.9, 93.2, 81.9],
  ["Only never-compressed photos", 96.9, 88.4, 91.7, 76.4, 91.3, 77.6],
  ["100 ImageNet pairs", 97.9, 87.7, 93.7, 81.1, 93.4, 82.4],
  ["Stable Diffusion decoders only", 98.1, 88.2, 93.1, 80.2, 93.0, 81.7],
  ["16-channel decoders only", 97.9, 88.4, 93.2, 78.4, 93.0, 80.2],
  ["Ledoit–Wolf whitening", 98.3, 87.7, 93.6, 80.5, 93.8, 81.9],
  ["400 ImageNet pairs", 98.1, 87.7, 93.5, 80.8, 93.7, 82.3],
  ["Regularization 0.001", 97.9, 87.2, 92.3, 78.3, 92.7, 80.3],
  ["Regularization 0.1", 98.2, 88.1, 94.4, 80.7, 94.4, 82.1],
  ["Regularization 1.0", 97.9, 88.4, 94.2, 77.9, 94.1, 79.8],
  ["Nuisance projection, 4 axes", 98.2, 87.3, 93.7, 80.1, 93.9, 81.8],
  ["Nuisance projection, 16 axes", 97.9, 86.5, 93.8, 79.2, 94.0, 81.0],
  ["Nuisance projection, 64 axes", 97.6, 86.5, 92.7, 77.5, 93.1, 79.7]
];

// Table 18, public images. AUROC, true positive rate, false positive rate
// for PairTrace, its clean-only baseline and Community Forensics.
const operations=[
  ["JPEG quality 50", [74.4, 14.5, 1.8], [68.4, 5.1, 1.4], [86.2, 67.8, 12.9]],
  ["JPEG quality 30", [67.7, 27.1, 11.4], [67.0, 13.9, 4.4], [79.0, 41.5, 7.5]],
  ["JPEG 2000", [69.4, 37.0, 17.4], [65.1, 92.6, 82.1], [77.5, 60.9, 22.1]],
  ["JPEG, resize, JPEG", [81.6, 53.6, 15.2], [74.6, 9.1, 1.7], [85.6, 61.3, 7.6]],
  ["Malvar demosaicing", [82.8, 85.5, 40.2], [79.2, 98.5, 86.1], [89.8, 88.2, 30.8]],
  ["Blur (σ = 1)", [88.2, 76.2, 19.2], [89.9, 76.5, 14.8], [90.9, 91.6, 37.2]],
  ["Blur (σ = 2)", [76.3, 80.6, 44.5], [85.2, 95.6, 57.9], [82.9, 94.9, 66.5]],
  ["Sharpen and gamma", [86.2, 79.8, 29.0], [88.0, 87.6, 30.6], [89.9, 75.8, 13.6]],
  ["Film grain", [84.3, 85.4, 33.4], [88.0, 92.9, 42.6], [89.0, 81.6, 19.4]],
  ["2× super-resolution", [89.0, 79.3, 21.7], [88.3, 82.0, 19.3], [92.3, 89.3, 24.4]]
];

// Table 7. Held-out reconstruction scores, one training family per row.
const families=[
  ["4-channel KL", 1.0, 0.981, 0.998, 1.0, 0.998, 0.732],
  ["16-channel KL", 0.997, 0.995, 0.987, 0.996, 0.996, 0.879],
  ["DC-AE", 0.998, 0.967, 1.0, 1.0, 0.965, 0.667],
  ["VQ", 0.997, 0.974, 0.994, 1.0, 0.999, 0.667],
  ["Consistency", 0.995, 0.98, 0.981, 0.993, 0.997, 0.755],
  ["GAN", 0.704, 0.771, 0.603, 0.639, 0.718, 1.0]
];

// Each matrix cell reports a measured train/test combination.
const familyCodes=['KL4','KL16','DC-AE','VQ','Cons.','GAN'];
const familyNames=['4-channel KL (SDXL)','16-channel KL (FLUX, Qwen-Image)','DC-AE','VQ (MoVQ)','consistency decoder','GAN-based pairs'];
const matrix=$('#matrix');
const heading=label=>{
  const el=document.createElement('span');
  el.textContent=label;
  el.setAttribute('aria-hidden','true');
  matrix.append(el);
};
heading('Test →');
familyCodes.forEach(heading);
const cells=[];
function highlight(row,column){
  const chosen=cells[row*6+column];
  cells.forEach(btn=>{
    btn.tabIndex=btn===chosen?0:-1;
    btn.setAttribute('aria-pressed',btn===chosen);
  });
  text('#cell-note','Trained on '+familyNames[row]+' → tested on '+familyNames[column]+'. AUROC '+chosen.textContent+'%.');
}
families.forEach(([train,...scores],row)=>{
  heading(familyCodes[row]);
  scores.forEach((v,col)=>{
    const cell=document.createElement('button');
    cell.textContent=(100*v).toFixed(1);
    cell.setAttribute('aria-label','Train on '+train+', test on '+families[col][0]+', AUROC '+cell.textContent+'%');
    const lightness=v>=.94 ? 27+(1-v)*150 : 95-105*(v-.6);
    cell.style.backgroundColor='hsl(174 42% '+lightness+'%)';
    if(v<.94)cell.style.color='var(--ink)';
    cell.onclick=()=>highlight(row,col);
    cell.onkeydown=e=>{
      const direction={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowDown:[1,0],ArrowUp:[-1,0]}[e.key];
      if(!direction)return;
      e.preventDefault();
      const r=(row+direction[0]+6)%6,c=(col+direction[1]+6)%6;
      highlight(r,c);
      cells[r*6+c].focus({preventScroll:true});
    };
    cells.push(cell);
    matrix.append(cell);
  });
});
highlight(0,5);

// Table 9. The x positions use the actual counts, including the gap from 16 to 32.
const removed=[0,8,16,32];
const tasks=[[82.1,86.3,86.5,90.5],[41.2,37.5,36.5,33.5]];
const pointX=i=>45+removed[i]*11.7;
const pointY=delta=>82-7.3*delta;
function drawTradeoff(){
  let svg='';
  for(const n of [-8,-4,0,4,8]){
    svg+='<text x="30" y="'+(pointY(n)+4)+'" text-anchor="end">'+(n>0?'+':'')+n+'</text>';
    svg+='<path d="M40 '+pointY(n)+'H433" stroke="'+(n?'#e2e9eb':'#afc0c6')+'" stroke-width="1"/>';
  }
  svg+='<rect id="cut-mark" x="-12" y="7" width="24" height="147" rx="5" fill="#b2ced5" opacity=".26"/>';
  removed.forEach((n,i)=>svg+='<text x="'+pointX(i)+'" y="176" text-anchor="middle">'+n+'</text>');
  tasks.forEach((scores,j)=>{
    const coords=scores.map((s,i)=>pointX(i)+','+pointY(s-scores[0]));
    const color=j?'var(--blue)':'var(--teal)';
    svg+='<g class="series"><polyline fill="none" points="'+coords.join(' ')+'" stroke="'+color+'" stroke-width="3"/>';
    scores.forEach((s,i)=>svg+='<circle cx="'+pointX(i)+'" cy="'+pointY(s-scores[0])+'" r="4" fill="'+color+'" stroke="white"/>');
    svg+='</g>';
  });
  $('#tradeoff').innerHTML=svg;
}
function selectCut(i){
  $$('[data-cut]').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  $('#cut-mark').style.transform='translateX('+pointX(i)+'px)';
  $$('#tradeoff circle').forEach((c,k)=>c.setAttribute('r',k%4===i?6.5:4));
  tasks.forEach((s,j)=>text(j?'#read-recall':'#read-auroc',s[i].toFixed(1)+'%'));
}
drawTradeoff();
selectCut(3);
$$('[data-cut]').forEach((b,i)=>b.onclick=()=>selectCut(i));
$('#tradeoff').onpointerdown=e=>{
  const px=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse()).x;
  selectCut(removed.reduce((best,_,i)=>Math.abs(pointX(i)-px)<Math.abs(pointX(best)-px)?i:best,0));
};

// Table 18. The public datasets and the earlier JPEG pair study use different tasks.
const edit=$('#edit');
operations.forEach(([name],i)=>edit.add(new Option(name,i)));
function updateEdit(){
  const labels=['PairTrace','Baseline','Community Forensics'];
  $('#edited-scores').innerHTML=operations[edit.value].slice(1).map((scores,i)=>
    '<tr><th scope="row">'+labels[i]+'</th>'+scores.map(v=>'<td>'+v.toFixed(1)+'%</td>').join('')+'</tr>'
  ).join('');
}
edit.onchange=()=>{updateEdit();refresh($('#edited-scores'))};
updateEdit();

// Compare ablations with the reference from Table 17, using printed values.
const rangeOfRows=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const groups={
  key:[4,5,7,8,12,14,18],
  heads:[2,3],
  read:rangeOfRows(4,11),
  pairs:rangeOfRows(12,19),
  other:rangeOfRows(20,27),
  all:rangeOfRows(2,27)
};
let metric=0;
function drawVariants(){
  const pick=$('#ablation-set'), index=1+Number(pick.value)+metric;
  const label=metric?'F1':'AUROC',base=variants[1][index];
  const rows=[0,1,...groups[$('#variant-set').value]];
  const delta=k=>Math.round(10*(variants[k][index]-base))/10;
  const span=Math.max(1,...rows.map(k=>Math.abs(delta(k))));
  text('#metric-label',label+' (%)');
  text('#ablation-caption','Ablations on '+pick.selectedOptions[0].text+'. Change in '+label+' points from the untouched-pair baseline.');
  const body=$('#ablation-rows');
  body.replaceChildren();
  for(const k of rows){
    const row=body.insertRow(),name=document.createElement('th');
    name.scope='row';
    name.textContent=variants[k][0];
    row.append(name);
    row.insertCell().textContent=variants[k][index].toFixed(1);
    const d=delta(k),change=row.insertCell();
    change.className=d<0?'loss':d>0?'gain':'even';
    const sign=d<0?'−':d>0?'+':'';
    change.innerHTML='<div class="delta"><span aria-hidden="true"><i style="width:'+(48*Math.abs(d)/span)+'%"></i></span>'+(k===1?'—':sign+Math.abs(d).toFixed(1))+'</div>';
  }
  const weakest=rows.slice(2).reduce((a,b)=>delta(a)<=delta(b)?a:b);
  const insight=delta(weakest)<0
    ?'“'+variants[weakest][0]+'” shows the largest drop in this selection. '+label+' falls from '+base.toFixed(1)+'% to '+variants[weakest][index].toFixed(1)+'% ('+Math.abs(delta(weakest)).toFixed(1)+' points).'
    :'Every variant in this group matches or exceeds the baseline on '+label+'.';
  text('#insight',insight);
}
$('#variant-set').onchange=$('#ablation-set').onchange=drawVariants;
$$('[data-metric]').forEach(b=>b.onclick=()=>{
  metric=Number(b.dataset.metric);
  $$('[data-metric]').forEach(n=>n.setAttribute('aria-pressed',n===b));
  drawVariants();
});
drawVariants();
