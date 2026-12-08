import * as THREE from './assets/three.module.min.js';
import {markets,regions} from './markets.js';

// One GPU scene owns the planet, surface markers and routes. There is no CPU
// point-cloud projection, per-frame geometry creation or stepped route sampling.
export async function createGlobe({canvas,initialPaused,reducedMotion,onPauseChange}) {
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,20);
  camera.position.z=5;
  const planet=new THREE.Group();
  scene.add(planet);
  const initialYaw=-.92,initialPitch=.12;
  let yaw=initialYaw,pitch=initialPitch,velocityX=0,velocityY=0;
  let paused=initialPaused,visible=true,frame=0,lastTime=0,travel=0;
  let width=0,height=0,radius=1,drag=null,holdUntil=0,autoSpeed=0;
  let lost=false,disposed=false;
  const controller=new AbortController();
  const signal=controller.signal;
  const stage=canvas.closest('.globe-stage');
  const label=stage.querySelector('.globe-label');
  const motionButton=document.querySelector('#motion-toggle');
  const resetButton=document.querySelector('#globe-reset');
  const routeFilter=document.querySelector('#route-filter');
  const loader=new THREE.TextureLoader();
  const [map,normal,specular]=await Promise.all([
    loader.loadAsync('./assets/earth-day.jpg'),
    loader.loadAsync('./assets/earth-normal.jpg'),
    loader.loadAsync('./assets/earth-specular.jpg')
  ]);
  map.colorSpace=THREE.SRGBColorSpace;
  const anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  for(const texture of [map,normal,specular])texture.anisotropy=anisotropy;
  const earth=new THREE.Mesh(
    new THREE.SphereGeometry(1,96,64),
    new THREE.MeshPhongMaterial({map,normalMap:normal,normalScale:new THREE.Vector2(.65,.65),specularMap:specular,specular:new THREE.Color('#14232b'),shininess:38})
  );
  planet.add(earth);
  scene.add(new THREE.AmbientLight('#b3d0e3',.85));
  const sunlight=new THREE.DirectionalLight('#fff2dc',2.6);
  sunlight.position.set(-3,3.5,5);
  scene.add(sunlight);
  const atmosphere=new THREE.Mesh(
    new THREE.SphereGeometry(1.009,64,48),
    new THREE.ShaderMaterial({
      vertexShader:`varying vec3 vNormal; void main(){vNormal=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader:`varying vec3 vNormal; void main(){float rim=pow(1.0-abs(dot(normalize(vNormal),vec3(0.0,0.0,1.0))),3.0);gl_FragColor=vec4(0.19,0.42,0.68,rim*0.24);}`,
      side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false
    })
  );
  planet.add(atmosphere);

  const latLon=(lat,lon)=>new THREE.Vector3(
    Math.cos(lat*Math.PI/180)*Math.cos(lon*Math.PI/180),
    Math.sin(lat*Math.PI/180),
    -Math.cos(lat*Math.PI/180)*Math.sin(lon*Math.PI/180)
  );
  const newYork=latLon(40.71,-74);
  const destinations=markets.map(market=>latLon(market.lat,market.lon));
  class TradeRoute extends THREE.Curve {
    constructor(destination){super();this.destination=destination;this.angle=Math.acos(THREE.MathUtils.clamp(newYork.dot(destination),-.999999,.999999));this.denominator=Math.sin(this.angle);this.height=.045+.13*this.angle/Math.PI;}
    getPoint(t,target=new THREE.Vector3()){
      const a=Math.sin((1-t)*this.angle)/this.denominator;
      const b=Math.sin(t*this.angle)/this.denominator;
      return target.copy(newYork).multiplyScalar(a).addScaledVector(this.destination,b).multiplyScalar(1.004+this.height*Math.sin(Math.PI*t));
    }
  }
  // All 92 connections share three batched draws: paths, endpoints and moving
  // signals. Region/country filters change draw ranges, not scene complexity.
  const segments=64;
  const linePositions=new Float32Array(markets.length*segments*6);
  const markerPositions=new Float32Array(markets.length*3);
  const particlePositions=new Float32Array(markets.length*3);
  const sample=new THREE.Vector3();
  const curves=destinations.map(destination=>new TradeRoute(destination));
  curves.forEach((curve,i)=>{
    for(let segment=0;segment<segments;segment++){
      curve.getPoint(segment/segments,sample).toArray(linePositions,(i*segments+segment)*6);
      curve.getPoint((segment+1)/segments,sample).toArray(linePositions,(i*segments+segment)*6+3);
    }
    sample.copy(destinations[i]).multiplyScalar(1.007).toArray(markerPositions,i*3);
  });
  const routeGeometry=new THREE.BufferGeometry();
  routeGeometry.setAttribute('position',new THREE.BufferAttribute(linePositions,3));
  const routeMaterial=new THREE.LineBasicMaterial({color:'#c9f563',transparent:true,opacity:.18,depthWrite:false,toneMapped:false});
  const routeLines=new THREE.LineSegments(routeGeometry,routeMaterial);
  planet.add(routeLines);
  const dotCanvas=document.createElement('canvas');dotCanvas.width=32;dotCanvas.height=32;
  const dotContext=dotCanvas.getContext('2d');
  dotContext.fillStyle='#fff';dotContext.beginPath();dotContext.arc(16,16,13,0,Math.PI*2);dotContext.fill();
  const dotTexture=new THREE.CanvasTexture(dotCanvas);
  const markerGeometry=new THREE.BufferGeometry();markerGeometry.setAttribute('position',new THREE.BufferAttribute(markerPositions,3));
  const markerMaterial=new THREE.PointsMaterial({color:'#c9f563',map:dotTexture,size:2.8,sizeAttenuation:false,transparent:true,opacity:.9,alphaTest:.1,depthWrite:false,toneMapped:false});
  planet.add(new THREE.Points(markerGeometry,markerMaterial));
  const particleGeometry=new THREE.BufferGeometry();
  const particleAttribute=new THREE.BufferAttribute(particlePositions,3).setUsage(THREE.DynamicDrawUsage);
  particleGeometry.setAttribute('position',particleAttribute);
  const particleMaterial=new THREE.PointsMaterial({color:'#ecffce',map:dotTexture,size:1.9,sizeAttenuation:false,transparent:true,opacity:.9,alphaTest:.1,depthWrite:false,toneMapped:false});
  const particles=new THREE.Points(particleGeometry,particleMaterial);particles.frustumCulled=false;planet.add(particles);
  const pointMaterial=new THREE.MeshBasicMaterial({color:'#d7ff91',toneMapped:false});
  const ranges=new Map(regions.map(region=>{
    const first=markets.findIndex(market=>market.region===region.id);
    return [region.id,{first,count:region.count,focus:region.focus}];
  }));
  const homeMarker=new THREE.Mesh(new THREE.SphereGeometry(.011,12,8),pointMaterial);
  homeMarker.position.copy(newYork).multiplyScalar(1.006);
  planet.add(homeMarker);
  const homeWorld=new THREE.Vector3(),homeScreen=new THREE.Vector3();

  function wake(){
    if(!frame&&visible&&!document.hidden&&!lost&&!disposed)frame=requestAnimationFrame(render);
  }
  function render(time){
    frame=0;
    if(!visible||document.hidden||lost||disposed)return;
    const dt=lastTime?Math.min(time-lastTime,40):0;
    lastTime=time;
    if(!drag&&!paused){
      yaw+=velocityX*dt;
      pitch=THREE.MathUtils.clamp(pitch+velocityY*dt,-1.15,1.15);
      const friction=Math.exp(-dt/240);
      velocityX*=friction;velocityY*=friction;
      if(Math.abs(velocityX)<.000002)velocityX=0;
      if(Math.abs(velocityY)<.000002)velocityY=0;
      const targetSpeed=time>holdUntil?.000035:0;
      autoSpeed+=(targetSpeed-autoSpeed)*(1-Math.exp(-dt/700));
      yaw+=autoSpeed*dt;
      travel+=dt*.000045;
    }
    planet.rotation.set(pitch,yaw,0,'XYZ');
    for(let i=0;i<curves.length;i++)curves[i].getPoint((travel+i*.61803398875)%1,sample).toArray(particlePositions,i*3);
    particleAttribute.needsUpdate=true;
    renderer.render(scene,camera);
    // The home label follows its real surface marker and hides on the far side.
    homeMarker.getWorldPosition(homeWorld);
    homeScreen.copy(homeWorld).project(camera);
    const front=homeWorld.z>.14;
    label.style.opacity=front?'1':'0';
    label.style.transform=`translate3d(${(homeScreen.x*.5+.5)*width-18}px,${(-homeScreen.y*.5+.5)*height+14}px,0)`;
    if(!paused||drag)wake();
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();
    width=rect.width;height=rect.height;
    if(!width||!height)return;
    radius=Math.min(width*.42,height*.415);
    renderer.setSize(width,height,false);
    camera.left=-width/(2*radius);camera.right=width/(2*radius);
    camera.top=height/(2*radius);camera.bottom=-height/(2*radius);
    camera.updateProjectionMatrix();
    planet.position.set(width*.04/radius,height*.04/radius,0);
    lastTime=0;wake();
  }
  function setPaused(next){
    paused=next;
    if(paused){velocityX=0;velocityY=0;autoSpeed=0;}
    lastTime=0;onPauseChange(paused);wake();
  }
  function endDrag(event){
    if(!drag||event.pointerId!==drag.id)return;
    const canceled=event.type!=='pointerup';
    const stopped=performance.now()-drag.time>90;
    if(canceled||stopped||paused||reducedMotion.matches){velocityX=0;velocityY=0;}
    drag=null;
    canvas.classList.remove('dragging');
    if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
    holdUntil=performance.now()+4000;
    lastTime=0;wake();
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    const rect=canvas.getBoundingClientRect();
    const x=event.clientX-rect.left-width*.54,y=event.clientY-rect.top-height*.46;
    if(x*x+y*y>radius*radius*1.08)return;
    // Pan-y leaves ordinary vertical page scrolling available on touch screens.
    // A horizontal finger drag turns the globe; the mouse can tilt it too.
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,time:performance.now(),type:event.pointerType};
    velocityX=0;velocityY=0;autoSpeed=0;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('dragging');
    if(event.pointerType!=='touch')canvas.focus({preventScroll:true});
    wake();
  },{signal});
  canvas.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    const now=performance.now(),dt=Math.max(8,now-drag.time);
    const dx=(event.clientX-drag.x)/radius;
    const dy=drag.type==='touch'?0:(event.clientY-drag.y)/radius;
    yaw+=dx;
    pitch=THREE.MathUtils.clamp(pitch+dy,-1.15,1.15);
    velocityX=THREE.MathUtils.clamp(dx/dt,-.008,.008);
    velocityY=THREE.MathUtils.clamp(dy/dt,-.006,.006);
    drag.x=event.clientX;drag.y=event.clientY;drag.time=now;
    wake();
  },{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,endDrag,{signal});
  canvas.addEventListener('keydown',event=>{
    const directions={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]};
    if(event.key==='Home'){event.preventDefault();reset();return;}
    const direction=directions[event.key];if(!direction)return;
    event.preventDefault();yaw+=direction[0];pitch=THREE.MathUtils.clamp(pitch+direction[1],-1.15,1.15);
    velocityX=0;velocityY=0;autoSpeed=0;holdUntil=performance.now()+4000;wake();
  },{signal});
  function showRoutes(value,orient=true){
    let first=0,count=markets.length,focus=null;
    if(value.startsWith('market:')){
      const index=markets.findIndex(market=>market.code===value.slice(7));
      if(index<0)return;
      first=index;count=1;focus=[markets[index].lat,markets[index].lon];
    }else if(value!=='all'){
      const range=ranges.get(value);if(!range)return;
      first=range.first;count=range.count;focus=range.focus;
    }
    routeGeometry.setDrawRange(first*segments*2,count*segments*2);
    markerGeometry.setDrawRange(first,count);particleGeometry.setDrawRange(first,count);
    routeMaterial.opacity=value==='all'?.18:count===1?.75:.38;
    markerMaterial.size=count===1?5:3;
    if(orient){
      if(focus){const point=latLon(...focus);yaw=-Math.atan2(point.x,point.z);pitch=Math.atan2(point.y,Math.hypot(point.x,point.z));}
      else{yaw=initialYaw;pitch=initialPitch;}
      velocityX=0;velocityY=0;autoSpeed=0;holdUntil=performance.now()+6000;
    }
    canvas.setAttribute('aria-label',`Interactive Earth showing ${count} SAIKO GLOBAL market ${count===1?'connection':'connections'}. Drag to rotate. Arrow keys rotate; Home resets the view.`);
    lastTime=0;wake();
  }
  function reset(){routeFilter.value='all';showRoutes('all');}
  routeFilter.addEventListener('change',()=>showRoutes(routeFilter.value),{signal});
  resetButton.addEventListener('click',reset,{signal});
  motionButton.addEventListener('click',()=>setPaused(!paused),{signal});
  reducedMotion.addEventListener('change',event=>setPaused(event.matches),{signal});
  const resizeObserver=new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const intersectionObserver=new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;lastTime=0;
    if(visible)wake();else{if(drag)endDrag({pointerId:drag.id,type:'pointercancel'});cancelAnimationFrame(frame);frame=0;velocityX=0;velocityY=0;}
  },{threshold:.02});
  intersectionObserver.observe(canvas);
  document.addEventListener('visibilitychange',()=>{
    lastTime=0;
    if(document.hidden){if(drag)endDrag({pointerId:drag.id,type:'pointercancel'});cancelAnimationFrame(frame);frame=0;velocityX=0;velocityY=0;}
    else wake();
  },{signal});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0;},{signal});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;lastTime=0;wake();},{signal});
  window.addEventListener('pagehide',event=>{
    if(event.persisted)return;
    disposed=true;cancelAnimationFrame(frame);controller.abort();
    resizeObserver.disconnect();intersectionObserver.disconnect();
    scene.traverse(object=>{object.geometry?.dispose();});
    for(const texture of [map,normal,specular])texture.dispose();
    dotTexture.dispose();
    for(const material of [earth.material,atmosphere.material,routeMaterial,pointMaterial,markerMaterial,particleMaterial])material.dispose();
    renderer.dispose();
  },{signal});
  canvas.dataset.renderer='webgl';
  stage.classList.add('globe-ready');
  showRoutes(routeFilter.value,false);setPaused(paused);resize();
}
