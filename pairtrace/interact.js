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
  $$('h2,#plot,.barset,.rates').forEach(node=>reveal.observe(node));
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

// The six points are the measured layers of the paper's depth sweep.
// The detector's chosen read blocks are described separately under Method.
const blocks=[7,11,13,17,21,24];
const reads=[[.981,.998,.999,.997,.970,.930],[.855,.981,.983,.974,.928,.818]];
const plot=$('#plot'),layer=$('#layer');
const x=i=>52+393*(blocks[i]-7)/17;
const y=v=>242-425*(v-.5);
// Draw the observations once and move only the selected block and points.
function buildPlot(){
  let svg='<rect class="pointer" x="-12" y="8" width="24" height="234" rx="4" fill="#e4efe9"/>';
  for(let j=5;j<=10;j++){
    const v=j/10;
    svg+='<path d="M47 '+y(v)+'H455" stroke="#d4dfdc" stroke-width="1"/><text x="8" y="'+(y(v)+5)+'">'+v.toFixed(1)+'</text>';
  }
  blocks.forEach((b,k)=>svg+='<text class="tick" x="'+x(k)+'" y="270" text-anchor="middle">'+b+'</text>');
  reads.forEach((vals,j)=>{
    const color=j?'var(--teal)':'var(--rust)';
    svg+='<g class="series" fill="'+color+'"><polyline fill="none" stroke-width="3" stroke="'+color+'" points="'+vals.map((v,k)=>x(k)+','+y(v)).join(' ')+'"/>';
    vals.forEach((v,k)=>svg+='<circle cx="'+x(k)+'" cy="'+y(v)+'" r="4" stroke="#fffefb"/>');
    svg+='</g>';
  });
  plot.innerHTML=svg;
}
buildPlot();
function drawLayer(){
  const i=Number(layer.value);
  text('#layer-value',blocks[i]+' of 24');
  layer.setAttribute('aria-valuetext','Block '+blocks[i]+' of 24');
  text('#clip',reads[0][i].toFixed(3));text('#dino',reads[1][i].toFixed(3));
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
  const changed=b.getAttribute('aria-pressed')!=='true';
  $$('[data-group]').forEach(n=>n.setAttribute('aria-pressed',b===n));
  $$('tbody tr').forEach((r,i)=>results[s][i].forEach((v,j)=>r.cells[j+1].textContent=v.toFixed(1)));
  if(changed)$$('tbody td:nth-child(2),tbody td:nth-child(3)').forEach(refresh);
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
