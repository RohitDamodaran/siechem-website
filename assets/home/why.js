/* Home page "Why Choose Siechem": the open item picks the photo */
(()=>{const root=document.querySelector('.sc-why'),buttons=[...root.querySelectorAll('button')],images=root.querySelectorAll('figure img');
buttons.forEach((b,i)=>{b.addEventListener('click',()=>buttons.forEach((item,j)=>{item.setAttribute('aria-expanded',String(i===j));item.closest('.unit').querySelector('.detail').hidden=i!==j;images[j].setAttribute('aria-hidden',String(i!==j))}));
b.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?3:(i+(e.key==='ArrowDown'?1:3))%4;buttons[n].focus();buttons[n].click()})})})();
