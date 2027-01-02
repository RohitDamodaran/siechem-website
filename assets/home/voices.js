// Client testimonials slideshow on the Home page
(()=>{
 const area=document.querySelector('.sc-voices .stage')
 if(!area)return
 const items=area.querySelectorAll('article'),pics=area.querySelectorAll('.photos img'),steps=area.querySelectorAll('.steps button')
 const [prev,next,play]=area.querySelectorAll('.sv-nav > button')
 let current=0,timer,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,hover=false,focus=false
 function schedule(){
   clearTimeout(timer)
   const hold=paused||hover||focus||document.hidden
   area.querySelector('.messages').setAttribute('aria-live',hold?'polite':'off')
   if(!hold)timer=setTimeout(()=>show(current+1),8000)
 }
 function show(n){
   current=(n+items.length)%items.length
   items.forEach((item,i)=>{
     item.setAttribute('aria-hidden',current!==i)
     pics[i].setAttribute('aria-hidden',current!==i)
     steps[i].setAttribute('aria-pressed',current===i)
   })
   schedule()
 }
 function state(){
   play.title=paused?'Play slideshow':'Pause slideshow'
   play.setAttribute('aria-label',play.title)
   play.querySelector('path').setAttribute('d',paused?'M7 4L19 12L7 20Z':'M8 5v14M16 5v14')
   schedule()
 }
 play.onclick=()=>{paused=!paused;state()}
 prev.onclick=()=>show(current-1)
 next.onclick=()=>show(current+1)
 steps.forEach((b,i)=>b.onclick=()=>show(i))
 area.onpointerenter=e=>{if(e.pointerType!=='touch'){hover=true;schedule()}}
 area.onpointerleave=e=>{if(e.pointerType!=='touch'){hover=false;schedule()}}
 area.onfocusin=e=>{focus=e.target.matches(':focus-visible');schedule()}
 area.onfocusout=()=>{focus=false;schedule()}
 area.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1))}}
 let x,y
 area.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY;clearTimeout(timer)}
 area.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))show(current+(dx<0?1:-1));else schedule()}
 area.ontouchcancel=schedule
 document.addEventListener('visibilitychange',schedule)
 state()
})()
