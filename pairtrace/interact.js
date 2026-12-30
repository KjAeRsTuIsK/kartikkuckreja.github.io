'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const text = (selector, value) => { $(selector).textContent=value };
const focus = node => node.focus({preventScroll:true});
const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));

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

// The lens uses a crop of the same image, with coordinates in the print's rotated frame.
const face=$('#reveal'), picture=$('#exhibit'), lens=$('.lens'), answer=$('.answer');
let specimen=0;
function glass(x=.717,y=.375) {
  x=clamp(x,.095,.905); y=clamp(y,.095,.905);
  lens.style.left=x*100+'%';lens.style.top=y*picture.clientHeight+'px';
  const mag=2.12;
  const d=lens.firstElementChild.clientWidth;
  const size=mag*picture.clientWidth;
  const img=lens.firstElementChild.style;
  const ratio=picture.naturalWidth/picture.naturalHeight||1;
  const w=size*Math.max(1,ratio),h=size*Math.max(1,1/ratio);
  img.backgroundImage='url("'+examples[specimen].src+'")';
  img.backgroundSize=w+'px '+h+'px';
  img.backgroundPosition=(d/2-x*size-(w-size)/2)+'px '+(d/2-y*size-(h-size)/2)+'px';
}
face.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  const r=picture.getBoundingClientRect();
  const m=new DOMMatrix(getComputedStyle($('.print')).transform).inverse();
  const point=m.transformPoint(new DOMPoint(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2));
  glass(.5+point.x/picture.clientWidth,.5+point.y/picture.clientHeight);
});
face.onpointerleave=()=>glass();
picture.onload=()=>glass();
new ResizeObserver(()=>{if(!face.hidden)glass()}).observe(picture);
glass();
function showPhoto() {
  $('.scene').classList.remove('flipped');answer.hidden=true;face.hidden=false;
  const item=examples[specimen];
  picture.alt=item.desc;picture.src=item.src;
  face.setAttribute('aria-label',item.desc+'. Real or AI? Reveal the recorded result.');
  glass();focus(face);
}
face.onclick=()=>{
  const item=examples[specimen];
  text('#truth',item.real?'Real photograph':'AI-generated');
  text('#model',item.dataset+(item.real?'':' · '+item.generator.replace(/recraft-?v3/i,'Recraft v3')));
  $('#sample').src=item.src;
  text('#decision','Score '+item.score.toFixed(2)+(item.prediction?' > ':' < ')+item.threshold.toFixed(2)+' threshold');
  text('.answer small','Recorded prediction · '+(item.prediction?'AI':'Real'));
  face.hidden=true;answer.hidden=false;$('.scene').classList.add('flipped');
  focus($('#another'));
};
$('#back').onclick=showPhoto;
$('#another').onclick=()=>{specimen=(specimen+1)%examples.length;showPhoto()};
$('#demo').onclick=()=>{
  specimen=0;showPhoto();$('.scene').scrollIntoView({block:'center'});
};
const cinema=$('#cinema'),movie=$('video');
$('#watch').onclick=()=>{cinema.showModal();movie.play().catch(()=>{/* Native play control stays available. */})};
$('.close').onclick=()=>cinema.close();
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

const wipe=$('#wipe'), photo=$('#photo'), copy=$('#rebuilt'), diff=$('#diff');
let scene='bird',subtract=false,generation=0;
wipe.oninput=()=>{
  $('.comparison').style.setProperty('--split',wipe.value+'%');
  wipe.setAttribute('aria-valuetext',wipe.value+'% original, '+(100-wipe.value)+'% reconstruction');
};
wipe.oninput();
const narrow=matchMedia('(max-width:820px)');
function placeControls(){
  if(narrow.matches)$('#what .experiment').append($('#compare-tools'));
  else $('#what .lesson').insertBefore($('#compare-tools'),$('#what .onward'));
}
narrow.addEventListener('change',placeControls);
placeControls();
async function compare() {
  const ticket=++generation;
  const decoder=$('#decoder').value;
  const file='assets/'+scene+'-';
  const name={bird:'lorikeet',boat:'sailboat',car:'vintage car'}[scene];
  photo.alt='Original '+name+' photograph';copy.alt=$('#decoder').selectedOptions[0].text+' reconstruction of the '+name;
  if(photo.getAttribute('src')!==file+'photo.png')photo.src=file+'photo.png';
  if(copy.getAttribute('src')!==file+decoder+'.png')copy.src=file+decoder+'.png';
  $('#subtract').setAttribute('aria-pressed',subtract);
  text('#subtract',subtract?'Compare images':'Show differences');
  diff.hidden=true;wipe.disabled=subtract;
  if(!subtract){text('#diff-note','Original images and reconstructions from the paper.');return}
  try{
    await Promise.all([photo.decode(),copy.decode()]);
    if(ticket!==generation)return;
    const w=diff.width=photo.naturalWidth,h=diff.height=photo.naturalHeight;
    const ctx=diff.getContext('2d',{willReadFrequently:true});
    const pixels=img=>{ctx.drawImage(img,0,0,w,h);return ctx.getImageData(0,0,w,h)};
    const src=pixels(photo),out=pixels(copy);
    for(let i=0;i<out.data.length;i+=4)
      for(let c=i;c<i+3;c++)out.data[c]=128+4*(out.data[c]-src.data[c]);
    ctx.putImageData(out,0,0);diff.hidden=false;
    diff.setAttribute('role','img');diff.setAttribute('aria-label','Magnified differences in the '+name+' pair');
    text('#diff-note','Reconstruction minus original, magnified 4×. Gray pixels changed little. These differences include the trace and other reconstruction errors.');
  }catch{
    if(ticket!==generation)return;
    subtract=false;wipe.disabled=false;$('#subtract').setAttribute('aria-pressed',false);
    text('#subtract','Show differences');text('#diff-note','The comparison needs both files served from this website. Reload the page to retry.');
  }
}
$('#subtract').onclick=()=>{subtract=!subtract;compare()};
$('#decoder').onchange=compare;
$$('[data-photo]').forEach(b=>b.onclick=()=>{
  scene=b.dataset.photo;
  $$('[data-photo]').forEach(s=>s.setAttribute('aria-pressed',s===b));compare();
});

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
  let svg='<rect x="'+(x(i)-12)+'" y="8" width="24" height="234" fill="#fae4b4"/>';
  for(let j=5;j<=10;j++){
    const v=j/10;
    svg+='<path d="M47 '+y(v)+'H455" stroke="#d4dfdc" stroke-width="1"/><text x="8" y="'+(y(v)+5)+'">'+v.toFixed(1)+'</text>';
  }
  blocks.forEach((b,k)=>svg+='<text x="'+x(k)+'" y="270" text-anchor="middle" font-weight="'+(k===i?800:500)+'">'+b+'</text>');
  reads.forEach((vals,j)=>{
    const color=j?'#3d688e':'#bc4d36';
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
const dots=$('.dots');
for(let i=0;i<400;i++){
  const dot=document.createElement('i'),k=(i*113)%400;
  if(k<62)dot.className='flag';
  else if(k<164){dot.className='was';dot.style.transitionDelay=(k-62)*.01+'s'}
  dots.append(dot);
}
const observer=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){dots.classList.add('seen');observer.disconnect()}
},{threshold:.4});
observer.observe(dots);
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
