/* Home page "Inside Siechem": plays a card's video in a popup */
(()=>{
const popup=document.getElementById('siechem-player'),stage=popup.querySelector('.is-stage'),title=popup.querySelector('strong');
function stop(){
 const video=stage.querySelector('video');
 if(video){video.pause();video.removeAttribute('src');video.load()}
 stage.replaceChildren()
}
function closePlayer(){stop();popup.close()}
popup.querySelector('button').addEventListener('click',closePlayer);
popup.addEventListener('cancel',e=>{e.preventDefault();closePlayer()});
popup.addEventListener('close',()=>{if(!popup.open)stop()});
popup.addEventListener('click',e=>{
 if(e.target!==popup)return;
 const r=popup.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePlayer()
});
popup.closest('section').querySelectorAll('a.is-video').forEach(card=>{
 card.addEventListener('click',event=>{
  event.preventDefault();
  const id=new URL(card.href).searchParams.get('v');
  title.textContent=card.querySelector('h3').textContent;
  popup.showModal();
  popup.querySelector('.open-video').href=card.href;
  if(id){
   const frame=document.createElement('iframe');
   frame.title=title.textContent;
   frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
   frame.allowFullscreen=true;
   frame.referrerPolicy='strict-origin-when-cross-origin';
   frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(id)+'?autoplay=1&playsinline=1&rel=0';
   stage.replaceChildren(frame)
  }else{
   const video=document.createElement('video');
   video.controls=true;video.playsInline=true;video.autoplay=true;
   video.setAttribute('aria-label',title.textContent);
   video.src=card.href;stage.replaceChildren(video);
   video.play().catch(()=>{video.controls=true})
  }
 })
})
})();
