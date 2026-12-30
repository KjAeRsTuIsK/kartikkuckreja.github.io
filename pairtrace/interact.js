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
function locate() {
  $('header').classList.toggle('scrolled',scrollY>16);
  let current=0;
  sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=innerHeight*.32)current=i});
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-3)current=links.length-1;
  links.forEach((link,i)=>{
    if(i===current)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',locate,{passive:true});
window.addEventListener('resize',locate);
locate();

// Read the original recorded scores, one image at a time.
let specimen=0;
function showExample(delta){
  specimen=(specimen+delta+examples.length)%examples.length;
  const item=examples[specimen];
  $('#sample').src=item.src;
  $('#sample').alt=item.desc;
  text('#count','Example '+(specimen+1)+' of '+examples.length);
  text('#model',item.dataset+(item.real?'':' · '+item.generator.replace(/recraft-?v3/i,'Recraft v3')));
  text('#truth',item.real?'Real photograph':'AI-generated');
  text('#prediction',item.prediction?'AI-generated':'Real photograph');
  text('#score',item.score.toFixed(2));
}
$('#previous').onclick=()=>showExample(-1);
$('#another').onclick=()=>showExample(1);

const cinema=$('#cinema'),movie=$('video');
$('#watch').onclick=()=>{cinema.showModal();movie.play().catch(()=>{/* Native play control stays available. */})};
$('#cinema .close').onclick=()=>cinema.close();
cinema.addEventListener('click',e=>{if(e.target===cinema)cinema.close()});
cinema.onclose=()=>{movie.pause();focus($('#watch'))};

// Experiments use native controls and keyboard-navigable tabs.
const tabs=$$('[role=tab]');
function selectTab(button,move=false) {
  tabs.forEach(tab=>{
    const on=tab===button;
    tab.setAttribute('aria-selected',on);tab.tabIndex=on?0:-1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!on;
  });
  focus(button);
  if(move)$('.steps').scrollIntoView({block:'start'});
}
tabs.forEach((button,i)=>{
  button.onclick=()=>selectTab(button);
  button.onkeydown=e=>{
    const index={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];
    if(index!==undefined){e.preventDefault();selectTab(tabs[index])}
  };
});
$$('.onward').forEach(b=>b.onclick=()=>selectTab($('#tab-'+b.dataset.next),true));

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

// The six points are the measured layers of the paper's depth sweep.
// The detector's chosen read blocks are described separately under Method.
const blocks=[7,11,13,17,21,24];
const reads=[[.981,.998,.999,.997,.970,.930],[.855,.981,.983,.974,.928,.818]];
const plot=$('#plot'),layer=$('#layer');
const x=i=>52+393*(blocks[i]-7)/17;
const y=v=>242-425*(v-.5);
function drawLayer() {
  const i=Number(layer.value);
  text('#layer-value',blocks[i]+' of 24');
  layer.setAttribute('aria-valuetext','Block '+blocks[i]+' of 24');
  text('#clip',reads[0][i].toFixed(3));text('#dino',reads[1][i].toFixed(3));
  let svg='<rect x="'+(x(i)-12)+'" y="8" width="24" height="234" fill="#e7eee9"/>';
  for(let j=5;j<=10;j++){
    const v=j/10;
    svg+='<path d="M47 '+y(v)+'H455" stroke="#d4dfdc" stroke-width="1"/><text x="8" y="'+(y(v)+5)+'">'+v.toFixed(1)+'</text>';
  }
  blocks.forEach((b,k)=>svg+='<text x="'+x(k)+'" y="270" text-anchor="middle" font-weight="'+(k===i?800:500)+'">'+b+'</text>');
  reads.forEach((vals,j)=>{
    const color=j?'#3d688e':'#a94d38';
    svg+='<polyline fill="none" stroke-width="3" stroke="'+color+'" points="'+vals.map((v,k)=>x(k)+','+y(v)).join(' ')+'"/>';
    vals.forEach((v,k)=>svg+='<circle cx="'+x(k)+'" cy="'+y(v)+'" r="'+(i===k?7:4)+'" fill="'+color+'" stroke="white"/>');
  });
  plot.innerHTML=svg;
}
plot.onpointerdown=e=>{
  const rect=plot.getBoundingClientRect(),px=470*(e.clientX-rect.left)/rect.width;
  layer.value=blocks.reduce((pick,b,k)=>Math.abs(px-x(k))<Math.abs(px-x(pick))?k:pick,0);
  drawLayer();
};
layer.oninput=drawLayer;drawLayer();

// Tabulated CLIP-L scores, first using the untouched fit and then the refitted direction.
const jpeg=[[10,.52,.55],[20,.53,.63],[30,.59,.74],[50,.52,.87],[60,.68,.90],[80,.61,.89],[90,.80,.94],['Untouched',.99,.99]];
const quality=$('#quality');
quality.oninput=()=>{
  const [setting,original,retrained]=jpeg[quality.value];
  text('#quality-value',setting);quality.setAttribute('aria-valuetext',setting);
  [original,retrained].forEach((score,i)=>{
    text(i?'#refit':'#plain',score.toFixed(2));
    $$('.track i')[i].style.width=score*100+'%';
  });
  text('#jpeg-note',setting==='Untouched'?'Both use the same untouched pairs.':setting===10?'Both scores are close to chance (0.50).':'Retraining improves AUROC by '+(retrained-original).toFixed(2)+'. Lower JPEG quality means stronger compression.');
};
quality.oninput();

const results=[[[97.9,84.5],[96.7,88.2],[95.8,88.0],[90.5,82.9]],[[94.5,83.4],[93.2,83.0],[90.1,79.1],[89.6,74.7]]];
$$('[data-group]').forEach(b=>b.onclick=()=>{
  const s=Number(b.dataset.group);
  $$('[data-group]').forEach(n=>n.setAttribute('aria-pressed',b===n));
  $$('tbody tr').forEach((r,i)=>results[s][i].forEach((v,j)=>r.cells[j+1].textContent=v.toFixed(1)));
  text('#group-note',(s?'These 48 generators were absent from the compared detectors’ training lists and our decoder bank.':'These 43 generators use a decoder represented in our training pairs.')+' AUROC measures how often a generated image ranks above a photo. F1 balances precision and recall at a fixed threshold. Both are averages in percent. Training counts are approximate.');
});
$('[data-group="1"]').click();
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

// Load a paper figure only when someone requests it.
const figures=[
  ['overview',1,'From the studies to PairTrace','Controlled comparisons reveal what generators leave behind, where vision models encode it and why detectors miss it. Each finding informs a choice in PairTrace.'],
  ['cues',3,'What cues do detectors use?', 'The same edits affect detectors differently. We vary the reconstruction residual, regeneration strength, frequency bands and decoder upsampling to separate the cues.'],
  ['processing',4,'Why do detectors fail?', 'JPEG changes the direction separating photos and copies in feature space. Smoothing can move photos toward copies. A correlation between compression and the label can also create a shortcut.'],
  ['layers',5,'Where is the trace?', 'Detection peaks in the middle of the network. Replacing individual activations and removing selected components reveals which ones build the signal, carry it forward or suppress it.'],
  ['invariance',6,'Why does the trace fade?', 'Training on different views of a photo improves semantic recognition but reduces detection at the output. Removing late components in CLIP produces the opposite trade-off.'],
  ['pairtrace',7,'How PairTrace works', 'Two frozen models supply intermediate features. We whiten and combine them, then weight one clean reader and 16 processing-specific readers according to the inferred processing state.']
];
const gallery=$('#gallery');
let figureIndex=0;
function showFigure(n){
  figureIndex=(n+figures.length)%figures.length;
  const [asset,page,title,caption]=figures[figureIndex];
  const url='assets/figures/'+asset+'.png';
  text('#figindex','Figure '+(figureIndex+1)+' of '+figures.length);
  text('#figheading',title);
  text('#figcaption',caption);
  $('#paper-figure').alt=title+' '+caption;
  $('#paper-figure').src=url;
  $('#fullfig').href=url;
  $('#pdfpage').href='https://openreview.net/pdf?id=izreXDbAh2#page='+page;
  if(!gallery.open)gallery.showModal();
}
$('#paper-figures').onclick=()=>showFigure(0);
$('#diagram').onclick=()=>showFigure(5);
$('#prevfig').onclick=()=>showFigure(figureIndex-1);
$('#nextfig').onclick=()=>showFigure(figureIndex+1);
$('#gallery .close').onclick=()=>gallery.close();
gallery.onclick=event=>{if(event.target===gallery)gallery.close()};
gallery.onkeydown=event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    showFigure(figureIndex+(event.key==='ArrowRight'?1:-1));
  }
};
