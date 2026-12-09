const uiCopy = {
  formReady:'Your inquiry is ready. Continue in WhatsApp to review and send it.',
  formContinue:'Open WhatsApp',
  formFallback:'Prefer a call? Reach us at +1 (929) 554-1664.',
  pause:'Pause animations',play:'Resume animations',
  menuOpen:'Open menu',menuClose:'Close menu'
};
const t = key => uiCopy[key];
const motionButton = document.querySelector('#motion-toggle');
const header = document.querySelector('.header');
const menuButton = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('#mobile-nav');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;
document.querySelector('#year').textContent=new Date().getFullYear();

function setMenu(open, returnFocus=false) {
  header.classList.toggle('menu-open',open);
  menuButton.setAttribute('aria-expanded',String(open));
  menuButton.setAttribute('aria-label',t(open?'menuClose':'menuOpen'));
  mobileNav.inert=!open;
  if(returnFocus) menuButton.focus();
}
menuButton.addEventListener('click',()=>setMenu(!header.classList.contains('menu-open')));
mobileNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('menu-open'))setMenu(false,true);});
document.addEventListener('click',e=>{if(!header.contains(e.target)&&header.classList.contains('menu-open'))setMenu(false);});
matchMedia('(min-width:851px)').addEventListener('change',e=>{if(e.matches)setMenu(false);});

// One short double beat per mouse entry. Rapid exits settle from the current scale.
const headerHover = matchMedia('(hover:hover) and (pointer:fine)');
const headerPulses = new Map();
const headerPulseEase = getComputedStyle(document.documentElement).getPropertyValue('--ease-out').trim();
function stopHeaderPulses(){
  headerPulses.forEach(animation=>animation.cancel());
  headerPulses.clear();
}
function animateHeaderMark(mark,frames,duration){
  const transform=getComputedStyle(mark).transform;
  headerPulses.get(mark)?.cancel();
  const animation=mark.animate([{transform},...frames],{duration,easing:headerPulseEase});
  headerPulses.set(mark,animation);
  animation.onfinish=()=>{if(headerPulses.get(mark)===animation)headerPulses.delete(mark);};
}
document.querySelectorAll('.desktop-nav a,.footer-nav a').forEach(link=>{
  const mark=link.querySelector('.nav-section-pulse');
  if(!mark)return;
  link.addEventListener('pointerenter',event=>{
    if(!headerHover.matches||!['mouse','pen'].includes(event.pointerType)||reducedMotion.matches||paused||link.matches(':focus-visible'))return;
    animateHeaderMark(mark,[{transform:'scale(1.12)',offset:.22},{transform:'scale(1)',offset:.44},{transform:'scale(1.065)',offset:.68},{transform:'scale(1)'}],280);
  });
  link.addEventListener('pointerleave',()=>{
    if(!headerPulses.has(mark))return;
    if(paused||reducedMotion.matches){stopHeaderPulses();return;}
    animateHeaderMark(mark,[{transform:'scale(1)'}],125);
  });
  link.addEventListener('keydown',stopHeaderPulses);
});
reducedMotion.addEventListener('change',event=>{if(event.matches)stopHeaderPulses();});
headerHover.addEventListener('change',stopHeaderPulses);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHeaderPulses();});

document.querySelectorAll('[data-service]').forEach(link=>link.addEventListener('click',()=>{const select=document.querySelector('[name=interest]');if(!select)return;select.value=link.dataset.service;select.dispatchEvent(new Event('change',{bubbles:true}));}));

document.querySelectorAll('[data-route-view]').forEach(link=>link.addEventListener('click',()=>{
  const filter=document.querySelector('#route-filter');
  if(!filter)return;
  filter.value=link.dataset.routeView;
  filter.dispatchEvent(new Event('change'));
}));
document.querySelector('#inquiry-form')?.addEventListener('submit',e=>{
  e.preventDefault();
  const form=e.currentTarget;
  if(!form.reportValidity())return;
  const data=new FormData(form);
  const name=data.get('name').trim();
  const message=data.get('message').trim();
  if(!name||!message){const input=form.querySelector(!name?'[name=name]':'[name=message]');input.value='';input.reportValidity();return;}
  const interest=form.querySelector('[name=interest] option:checked').textContent;
  const company=data.get('company').trim();
  const category=form.querySelector('[name=category] option:checked');
  const origin=data.get('origin').trim();
  const destination=data.get('destination').trim();
  const details=[company?`Company: ${company}`:'',`I'm interested in: ${interest}`,category.value?`Product group: ${category.textContent}`:'',origin?`Origin: ${origin}`:'',destination?`Destination: ${destination}`:''].filter(Boolean).join('\n');
  const text=`Hello SAIKO GLOBAL!\n\nMy name is ${name}.\n${details}\n\n${message}`;
  const url=`https://wa.me/19295541664?text=${encodeURIComponent(text)}`;
  const status=document.querySelector('#form-status');
  status.replaceChildren(document.createTextNode(t('formReady')+' '));
  const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=t('formContinue');status.append(link,document.createElement('br'),document.createTextNode(t('formFallback')));
  status.hidden=false;
  window.open(url,'_blank','noopener,noreferrer');
});

if(!reducedMotion.matches && 'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.remove('waiting');observer.unobserve(entry.target);}}),{threshold:.12});
  document.querySelectorAll('.service-image').forEach(el=>{el.classList.add('reveal-photo','waiting');observer.observe(el);});
  document.querySelectorAll('.about-main,.approach-intro,.contact-copy').forEach(el=>{el.classList.add('reveal-text','waiting');observer.observe(el);});
  reducedMotion.addEventListener('change',e=>{if(e.matches){document.querySelectorAll('.waiting').forEach(el=>el.classList.remove('waiting'));observer.disconnect();}});
}

// The decorative connection pulse sleeps while it cannot be seen.
const heartbeat=document.querySelector('.connection-art');
if(heartbeat&&'IntersectionObserver' in window){
  let heartbeatVisible=false;
  const syncHeartbeat=()=>heartbeat.classList.toggle('heartbeat-idle',!heartbeatVisible||document.hidden);
  const heartbeatObserver=new IntersectionObserver(entries=>{heartbeatVisible=entries[0].isIntersecting;syncHeartbeat();},{threshold:.05});
  heartbeatObserver.observe(heartbeat);
  document.addEventListener('visibilitychange',syncHeartbeat);
}

function applyMotionState(next){
  paused=next;
  motionButton?.setAttribute('aria-pressed',String(paused));
  motionButton?.setAttribute('aria-label',t(paused?'play':'pause'));
  const label=motionButton?.querySelector('[data-motion-label]');
  if(label)label.textContent=t(paused?'play':'pause');
  document.body.classList.toggle('motion-paused',paused);
  if(paused)stopHeaderPulses();
}

// Interior pages can pause their animation without loading the Earth renderer.
if(motionButton&&!document.querySelector('#globe')){
  applyMotionState(paused);
  motionButton.addEventListener('click',()=>applyMotionState(!paused));
  reducedMotion.addEventListener('change',event=>{if(event.matches)applyMotionState(true);});
}

// GPU-rendered Earth with pointer and keyboard controls.
async function initGlobe(){
  const canvas=document.querySelector('#globe');
  if(!canvas)return;
  try {
    const {createGlobe}=await import('./globe.js');
    await createGlobe({canvas,initialPaused:paused,reducedMotion,onPauseChange:applyMotionState});
  } catch(error) {
    canvas.closest('.globe-stage').classList.add('globe-fallback');
    document.querySelector('#globe-reset').hidden=true;
    motionButton.hidden=true;
    console.warn('Interactive Earth is unavailable on this browser.',error);
  }
}
initGlobe();

// Phone quick-contact buttons appear after the hero and step aside for the contact section and footer.
{
  const quick = document.querySelector('.quick-contact');
  const zones = [document.querySelector('.hero'), document.querySelector('#contact'), document.querySelector('.footer')].filter(Boolean);
  if (quick && zones.length && 'IntersectionObserver' in window) {
    const visible = new Set();
    const update = () => {
      const show = visible.size === 0;
      quick.classList.toggle('is-visible', show);
      quick.inert = !show;
    };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
      update();
    });
    // Start hidden until the first observation arrives.
    visible.add(zones[0]);
    update();
    zones.forEach(zone => observer.observe(zone));
  }
}
