// "From Design to Delivery" stages on the Home page
(()=>{
const root=document.querySelector('.sc-process')
if(!root)return
const panels=[...root.querySelectorAll('.pr-panel')],points=[...root.querySelectorAll('.pr-point')],rail=root.querySelector('.pr-rail'),deck=root.querySelector('.pr-deck')
let index=0,timer,start
function choose(n){
 clearTimeout(timer)
 index=(n+5)%5
 panels.forEach((el,i)=>{
 el.setAttribute('aria-pressed',i===index)
 points[i].setAttribute('aria-pressed',i===index)
 points[i].classList.toggle('pr-past',i<index)
 })
 rail.style.setProperty('--progress',index*25+'%')
 root.querySelector('.pr-sr').textContent=panels[index].innerText
}
panels.forEach((panel,i)=>{
 panel.onpointerenter=e=>{if(e.pointerType==='mouse'&&innerWidth>940){clearTimeout(timer);timer=setTimeout(()=>choose(i),110)}}
 panel.onpointerleave=()=>clearTimeout(timer)
 for(const b of [panel,points[i]]){
 b.onclick=()=>choose(i)
 b.onkeydown=e=>{
 const n=({ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:4})[e.key]
 if(n===undefined)return
 e.preventDefault();choose(n);(b===panel&&innerWidth>940?panels:points)[index].focus({preventScroll:true})
 }
 }
})
deck.ontouchstart=e=>{start=e.touches[0]}
deck.ontouchend=e=>{if(!start||innerWidth>940)return
const end=e.changedTouches[0],dx=end.clientX-start.clientX
if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)){if(e.cancelable)e.preventDefault();choose(index+(dx<0?1:-1))}
start=null}
})()
