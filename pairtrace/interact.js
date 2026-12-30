'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const text = (selector, value) => { $(selector).textContent=value };
const focus = node => node.focus({preventScroll:true});

function menu(open) {
  $('.mast').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',String(open));
}
$('#menu').onclick=()=>menu(!$('.mast').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('.mast').classList.contains('open')){menu(false);focus($('#menu'))}
});
const links=$$('nav a');
const sections=links.map(a=>$(a.hash));
let active=-1;
function locate() {
  let current=0;
  sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=innerHeight*.32)current=i});
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)current=links.length-1;
  if(current===active)return;
  active=current;
  links.forEach((link,i)=>{
    if(i===current)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',locate,{passive:true});
window.addEventListener('resize',locate);
locate();

// Only animate the marks once, leaving all the text and controls in place.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if(!reduced.matches && 'IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      if(!isIntersecting)return;
      target.classList.add('draw');
      reveal.unobserve(target);
    });
  },{threshold:.24});
  $$('h2,#plot,#tradeoff,.barset,.rates').forEach(node=>reveal.observe(node));
}
function refresh(node){
  if(reduced.matches || !node.animate)return;
  node.animate([{opacity:.45},{opacity:1}],{duration:245,easing:'ease-out'});
}

// Read the original recorded scores, one image at a time.
let specimen=0;
function showExample(delta){
  specimen=(specimen+delta+examples.length)%examples.length;
  const item=examples[specimen];
  $('#sample').onload=()=>refresh($('#sample'));
  $('#sample').src=item.src;
  $('#sample').alt=item.desc;
  text('#count','Example '+(specimen+1)+' of '+examples.length);
  text('#model',item.dataset+(item.real?'':' · '+item.generator.replace(/recraft-?v3/i,'Recraft v3')));
  text('#truth',item.real?'Real photograph':'AI-generated');
  text('#prediction',item.prediction?'AI-generated':'Real photograph');
  text('#score',item.score.toFixed(2));
  refresh($('.predictions dl'));
}
$('#previous').onclick=()=>showExample(-1);
$('#another').onclick=()=>showExample(1);

const cinema=$('#cinema'),movie=$('video');
$('#watch').onclick=()=>{cinema.showModal();movie.play().catch(()=>{/* Native play control stays available. */})};
$('#cinema .close').onclick=()=>cinema.close();
cinema.addEventListener('click',e=>{if(e.target===cinema)cinema.close()});
cinema.onclose=()=>{movie.pause();focus($('#watch'))};

// Display the matched pair and its signed, contrast-enhanced residual together.
const photo=$('#photo'), copy=$('#rebuilt'), diff=$('#diff');
const explanation=$('#diff-note').textContent;
let generation=0;
async function compare() {
  const ticket=++generation;
  const scene=$('#subject').value;
  const decoder=$('#decoder').value;
  const file='assets/'+scene+'-';
  const name=$('#subject').selectedOptions[0].text.toLowerCase();
  const decoderName=$('#decoder').selectedOptions[0].text;
  const original=new Image(),reconstruction=new Image();
  original.src=file+'photo.png';
  reconstruction.src=file+decoder+'.png';
  $('.pairs').setAttribute('aria-busy','true');
  try {
    await Promise.all([original.decode(),reconstruction.decode()]);
    if(ticket!==generation)return;
    const w=diff.width=original.naturalWidth,h=diff.height=original.naturalHeight;
    const ctx=diff.getContext('2d',{willReadFrequently:true});
    const pixels=img=>{ctx.drawImage(img,0,0,w,h);return ctx.getImageData(0,0,w,h)};
    const src=pixels(original),out=pixels(reconstruction);
    for(let i=0;i<out.data.length;i+=4)
      for(let c=i;c<i+3;c++)out.data[c]=128+4*(out.data[c]-src.data[c]);
    ctx.putImageData(out,0,0);
    diff.setAttribute('aria-label','Pixel differences in the '+name+' pair at four times contrast');
    photo.src=original.src;
    copy.src=reconstruction.src;
    photo.alt='Original '+name+' photograph';
    copy.alt=decoderName+' reconstruction of the '+name;
    text('#diff-note',explanation);
    $('.triptych').hidden=false;
    if(ticket>1)refresh($('.triptych'));
  } catch {
    if(ticket!==generation)return;
    $('.triptych').hidden=true;
    text('#diff-note','This pair could not be loaded. Choose a different scene or decoder to try again.');
  } finally {
    if(ticket===generation)$('.pairs').removeAttribute('aria-busy');
  }
}
$('#decoder').onchange=compare;
$('#subject').onchange=compare;
compare();

// Layer probes. The paired view shows six shared measurements from the study.
// The additional networks use all measured blocks from the depth sweep (Fig. 10).
const pairedBlocks=[7,11,13,17,21,24];
const pairedReads=[[.981,.998,.999,.997,.970,.930],[.855,.981,.983,.974,.928,.818]];
const depthRuns=[
  ["CLIP B/16", 0.644679, 0.696062, 0.788717, 0.918816, 0.980227, 0.994947, 0.998541, 0.997692, 0.995073, 0.978126, 0.955325, 0.923053],
  ["CLIP B/32", 0.563983, 0.660097, 0.66649, 0.88675, 0.986951, 0.988023, 0.985081, 0.97859, 0.963694, 0.903313, 0.847985, 0.843898],
  ["CLIP L/14 · 336 px", 0.592898, 0.687569, 0.692979, 0.761945, 0.837395, 0.951821, 0.97771, 0.99469, 0.998808, 0.997719, 0.997798, 0.99843, 0.998948, 0.998723, 0.997754, 0.99762, 0.994554, 0.993422, 0.980823, 0.960123, 0.944194, 0.928433, 0.895845, 0.882685],
  ["CLIP L/14 · LAION", 0.554447, 0.62792, 0.662286, 0.833979, 0.964054, 0.983411, 0.993783, 0.9988, 0.998853, 0.998844, 0.999314, 0.999256, 0.998935, 0.998261, 0.998294, 0.99758, 0.997657, 0.996296, 0.994633, 0.994298, 0.991166, 0.983142, 0.967493, 0.946245],
  ["DINOv2 L/14", 0.520598, 0.577221, 0.563632, 0.61467, 0.741666, 0.783407, 0.784267, 0.760547, 0.796398, 0.886206, 0.926056, 0.932897, 0.911639, 0.921363, 0.931264, 0.911133, 0.908556, 0.871251, 0.85775, 0.815487, 0.789097, 0.761993, 0.652899, 0.583104],
  ["DINOv2 B/14", 0.601301, 0.656476, 0.687217, 0.784577, 0.8825, 0.891979, 0.830227, 0.804474, 0.816034, 0.766033, 0.67448, 0.590705],
  ["DINO B/16", 0.490063, 0.568407, 0.626074, 0.662286, 0.695672, 0.678061, 0.660694, 0.637926, 0.631608, 0.625537, 0.606844, 0.587578],
  ["SigLIP2 B/16", 0.756136, 0.857727, 0.921503, 0.911826, 0.861818, 0.803051, 0.729444, 0.672503, 0.666492, 0.637228, 0.623151, 0.606529],
  ["DeiT B/16", 0.509818, 0.5934, 0.624662, 0.673616, 0.716161, 0.737688, 0.711953, 0.686444, 0.650145, 0.640503, 0.614141, 0.597331],
  ["MAE B/16", 0.612844, 0.672104, 0.737489, 0.819207, 0.85615, 0.855148, 0.872597, 0.842818, 0.799513, 0.778771, 0.747154, 0.712148],
  ["ViT B/16 · IN-21k", 0.530648, 0.645176, 0.691479, 0.803744, 0.859158, 0.852888, 0.849173, 0.808612, 0.815827, 0.794184, 0.756402, 0.679915]
];
const plot=$('#plot'),layer=$('#layer'),backbone=$('#backbone');
depthRuns.forEach(([name])=>backbone.add(new Option(name)));
let blocks=pairedBlocks,reads=pairedReads;
const x=i=>52+393*(blocks[i]-blocks[0])/(blocks.at(-1)-blocks[0]);
const y=v=>232-405*(v-.5);
// Draw the observations once and move only the selected block and points.
function buildPlot(){
  let svg='<rect class="pointer" x="-12" y="8" width="24" height="234" rx="4" fill="#e4efe9"/>';
  for(let j=5;j<=10;j++){
    const v=j/10;
    svg+='<path d="M47 '+y(v)+'H455" stroke="#d4dfdc" stroke-width="1"/><text x="8" y="'+(y(v)+5)+'">'+Math.round(v*100)+'</text>';
  }
  blocks.forEach((b,k)=>{
    const tick=blocks.length===24 && k!==0 && b%4!==0 ? '' : b;
    svg+='<text class="tick" x="'+x(k)+'" y="270" text-anchor="middle">'+tick+'</text>';
  });
  reads.forEach((vals,j)=>{
    const color=j?'var(--teal)':'var(--rust)';
    svg+='<g class="series" fill="'+color+'"><polyline fill="none" stroke-width="3" stroke="'+color+'" points="'+vals.map((v,k)=>x(k)+','+y(v)).join(' ')+'"/>';
    vals.forEach((v,k)=>svg+='<circle cx="'+x(k)+'" cy="'+y(v)+'" r="4" stroke="#fffefb"/>');
    svg+='</g>';
  });
  plot.innerHTML=svg;
}
backbone.onchange=()=>{
  const single=backbone.selectedIndex>0;
  const [name,...scores]=single?depthRuns[backbone.selectedIndex-1]:['CLIP-L'];
  blocks=single?scores.map((_,i)=>i+1):pairedBlocks;
  reads=single?[scores]:pairedReads;
  layer.max=blocks.length-1;
  layer.value=single?scores.indexOf(Math.max(...scores)):2;
  text('#first-model',name);
  $('#second-model').hidden=single;
  plot.setAttribute('aria-label',single?name+' reconstruction AUROC by block, highest at block '+blocks[layer.value]:'CLIP-L and DINOv3-L reconstruction AUROC by block');
  buildPlot();
  drawLayer();
  refresh(plot);
};
buildPlot();
function drawLayer(){
  const i=Number(layer.value);
  text('#layer-value',blocks[i]+' of '+blocks.at(-1));
  layer.setAttribute('aria-valuetext','Block '+blocks[i]+' of '+blocks.at(-1));
  text('#clip',(100*reads[0][i]).toFixed(1)+'%');
  if(reads[1])text('#dino',(100*reads[1][i]).toFixed(1)+'%');
  $('#plot .pointer').style.transform='translateX('+x(i)+'px)';
  $$('#plot .tick').forEach((label,k)=>label.setAttribute('font-weight',i===k?800:500));
  $$('#plot circle').forEach((point,k)=>point.setAttribute('r',k%blocks.length===i?7:4));
}
plot.onpointerdown=e=>{
  const px=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse()).x;
  layer.value=blocks.reduce((pick,b,k)=>Math.abs(px-x(k))<Math.abs(px-x(pick))?k:pick,0);
  drawLayer();
};
layer.oninput=drawLayer;drawLayer();

// Tabulated CLIP-L scores, first using the untouched fit and then the refitted direction.
const jpeg=[[10,.524,.552],[20,.533,.630],[30,.59,.74],[50,.521,.871],[60,.68,.90],[80,.61,.89],[90,.80,.94],['Untouched',.99,.99]];
const quality=$('#quality');
quality.oninput=()=>{
  const [setting,original,retrained]=jpeg[quality.value];
  text('#quality-value',setting);quality.setAttribute('aria-valuetext',setting);
  [original,retrained].forEach((score,i)=>{
    text(i?'#refit':'#plain',(100*score).toFixed(1)+'%');
    $$('.track i')[i].style.width=score*100+'%';
  });
  text('#jpeg-note',setting==='Untouched'?'Both use the same untouched pairs.':setting===10?'Both scores are close to chance (50%).':'Retraining improves AUROC by '+(100*(retrained-original)).toFixed(1)+' points. Lower quality means stronger compression.');
};
quality.oninput();

// The headline comparison includes all 48 unseen generators (Table 2).
function benchmark(button){
  const unseen=button.dataset.group==='1';
  const changed=button.getAttribute('aria-pressed')!=='true';
  $$('[data-group]').forEach(b=>b.setAttribute('aria-pressed',button===b));
  $$('#benchmark tbody tr').forEach(row=>{
    const scores=unseen?row.dataset.unseen:row.dataset.known;
    scores.split('/').forEach((score,i)=>row.cells[i+1].textContent=score);
  });
  if(changed)refresh($('#benchmark tbody'));
  text('#group-note',unseen
    ?'All 48 unseen generators were absent from the detectors’ training lists and our decoder bank. PairTrace achieved 94.5% mean AUROC and 83.4% F1.'
    :'These 43 generators use decoders represented in our training pairs. PairTrace has the highest mean AUROC. Community Forensics has the highest F1.');
  text('#intervals',unseen
    ?'The 95% bootstrap intervals for mean AUROC overlap on unseen generators. PairTrace spans 92.4–96.3% and Community Forensics spans 91.1–95.0% (Table 16).'
    :'The 95% bootstrap intervals for mean AUROC overlap on known decoders. PairTrace spans 96.9–98.8% and Community Forensics spans 94.0–98.6% (Table 15).');
}
$$('[data-group]').forEach(button=>button.onclick=()=>benchmark(button));
benchmark($('[data-group="1"]'));
$('#more-detectors').onclick=e=>{
  const button=e.currentTarget;
  const open=button.getAttribute('aria-expanded')!=='true';
  $$('#benchmark tbody tr').slice(4).forEach(row=>row.hidden=!open);
  button.setAttribute('aria-expanded',open);
  button.textContent=open?'Show fewer detectors':'Show all 12 detectors';
  if(!open && button.getBoundingClientRect().top<80)$('#results').scrollIntoView();
};

$('#bib').onclick=async()=>{
  const code=$('#citation');
  try{
    await navigator.clipboard.writeText(code.textContent);
    text('#bib span','Copied!');
    setTimeout(()=>text('#bib span','Copy BibTeX'),2000);
  }catch{
    const range=document.createRange();range.selectNodeContents(code);
    const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
    text('#copy-note','Citation selected. Use your browser’s Copy command.');
  }
};
