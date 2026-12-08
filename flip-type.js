// Website adaptation of OpenMotion Giant Flip Type: two lightweight 3D flaps,
// not a video player. Existing SAIKO typography and brand colours take priority.
(()=>{
  const word=document.querySelector('#hero-title .hero-line:last-child');
  if(!word||!word.animate)return;
  const title=document.querySelector('#hero-title');
  title.setAttribute('aria-label','A world of possibility.');
  const words=['possibility.','connections.','opportunity.','trade.'];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let index=0,timer=0,animations=[],inView=true,destroyed=false,revision=0;
  word.classList.add('flip-word');word.setAttribute('aria-hidden','true');
  const staticWord=document.createElement('span');staticWord.className='flip-static';staticWord.textContent=words[0];word.replaceChildren(staticWord);
  const blocked=()=>reduce.matches||document.hidden||!inView||document.body.classList.contains('motion-paused');
  function clearTimer(){clearTimeout(timer);timer=0;}
  function schedule(){clearTimer();if(!blocked()&&!destroyed&&!animations.length)timer=setTimeout(flip,5600);}
  function settle(advance=false,reset=false){
    // A stopped headline must remain readable. Invalidate the old completion
    // promise before cancelling, so it cannot advance the word a second time.
    revision++;clearTimer();
    const interrupted=animations;animations=[];
    interrupted.forEach(animation=>animation.cancel());
    if(reset)index=0;
    else if(advance)index=(index+1)%words.length;
    staticWord.textContent=words[index];
    word.replaceChildren(staticWord);word.classList.remove('is-flipping');
  }
  async function flip(){
    if(blocked()||destroyed){schedule();return;}
    const current=words[index],next=words[(index+1)%words.length],version=++revision;
    const face=(className,text)=>{const span=document.createElement('span');span.className=`flip-face ${className}`;span.textContent=text;span.setAttribute('aria-hidden','true');return span;};
    const nextUpper=face('flip-upper flip-next-upper',next);
    const currentLower=face('flip-lower flip-current-lower',current);
    const currentUpper=face('flip-upper flip-current-upper',current);
    const nextLower=face('flip-lower flip-next-lower',next);
    word.append(nextUpper,currentLower,currentUpper,nextLower);word.classList.add('is-flipping');
    const easing='cubic-bezier(0.23, 1, 0.32, 1)';
    animations=[currentUpper.animate([{transform:'rotateX(0deg)'},{transform:'rotateX(-90deg)'}],{duration:200,easing,fill:'forwards'}),nextLower.animate([{transform:'rotateX(90deg)'},{transform:'rotateX(0deg)'}],{duration:210,delay:150,easing,fill:'forwards'})];
    try{await Promise.all(animations.map(animation=>animation.finished));}catch{}
    if(version!==revision)return;
    index=(index+1)%words.length;staticWord.textContent=words[index];
    animations.forEach(animation=>animation.cancel());animations=[];word.replaceChildren(staticWord);word.classList.remove('is-flipping');schedule();
  }
  function sync(){
    clearTimer();
    if(reduce.matches){settle(false,true);return;}
    if(blocked()){
      if(animations.length){
        const progress=animations[1]?.effect?.getComputedTiming().progress??0;
        settle(progress>=.5);
      }
      return;
    }
    schedule();
  }
  const observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:.2});observer.observe(word);
  const pauseObserver=new MutationObserver(sync);pauseObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
  reduce.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',event=>{if(event.persisted)return;destroyed=true;revision++;clearTimer();animations.forEach(animation=>animation.cancel());observer.disconnect();pauseObserver.disconnect();reduce.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);});
  schedule();
})();
