addEventListener('load',function(){
  var up=document.createElement('button');up.id='pro-top';up.type='button';up.textContent='↑';up.setAttribute('aria-label','Наверх');
  document.body.append(up);
  up.onclick=function(){scrollTo({top:0,behavior:'smooth'})};
  addEventListener('scroll',function(){up.classList.toggle('on',scrollY>600)},{passive:true});
  if(!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(list){
    list.forEach(function(e){if(e.isIntersecting){e.target.classList.add('pro-in');io.unobserve(e.target)}});
  });
  document.querySelectorAll('section:not(.banner)>.content').forEach(function(el){
    if(el.getBoundingClientRect().top>innerHeight){el.classList.add('pro-fade');io.observe(el)}
  });
});
addEventListener('DOMContentLoaded',function(){
  var line=document.querySelector('.pc-header .topline'),menu=document.querySelector('.header-menu .content');
  if(!line||!menu)return;
  var box=document.createElement('div');box.className='pro-soc';
  line.querySelectorAll('a').forEach(function(a){a.setAttribute('aria-label',a.href.indexOf('t.me')>-1?'Telegram':'Instagram');box.append(a)});
  menu.append(box);
});
addEventListener('DOMContentLoaded',function(){
  var root=document.documentElement,b=document.createElement('button');b.id='pro-theme';b.type='button';
  function label(){b.textContent=root.classList.contains('dark')?'☀ Светлая':'☾ Тёмная'}
  b.onclick=function(){var d=root.classList.toggle('dark');try{localStorage.setItem('theme',d?'dark':'light')}catch(e){}label()};
  label();document.body.append(b);
});
addEventListener('load',function(){
  var c=document.querySelector('.header-content');
  if(c&&c.offsetHeight)c.parentNode.style.minHeight=c.parentNode.offsetHeight+'px';
});
function proSyncTheme(){
  try{var t=localStorage.getItem('theme');if(!t)return;document.documentElement.classList.toggle('dark',t==='dark')}catch(e){}
  var b=document.getElementById('pro-theme');if(b)b.textContent=document.documentElement.classList.contains('dark')?'☀ Светлая':'☾ Тёмная';
}
addEventListener('pageshow',proSyncTheme);
addEventListener('storage',proSyncTheme);
/* Заявки без сервера: открываем WhatsApp клиники с готовым текстом */
addEventListener('submit',function(e){
  e.preventDefault();e.stopImmediatePropagation();
  var lines=['Здравствуйте! Заявка с сайта Aurora dent:'];
  e.target.querySelectorAll('input,textarea,select').forEach(function(f){
    if(/hidden|submit|button|checkbox|radio|file/.test(f.type)||!f.value.trim())return;
    lines.push((f.placeholder||f.name||'Поле')+': '+f.value.trim());
  });
  if(lines.length<2){alert('Заполните имя и телефон');return}
  if(e.target.dataset.mail){location.href='mailto:'+e.target.dataset.mail+'?subject='+encodeURIComponent('Письмо директору')+'&body='+encodeURIComponent(lines.slice(1).join('\n'));return}
  var url='https://wa.me/996550687988?text='+encodeURIComponent(lines.join('\n'));
  if(!window.open(url,'_blank'))location.href=url;
},true);

/* свои окна для «Заказать звонок», «Записаться» и «Письмо директору» */
addEventListener('click',function(e){
  var b=e.target.closest('button,a,.opencollback,.header-row__btn,[class*="callback"],[class*="collback"]');
  if(!b||b.closest('form,.pro-modal'))return;
  var t=b.textContent.trim(),boss=b.matches('.js__director')||t==='Письмо директору';
  if(!boss&&!b.matches('.opencollback')&&t!=='Заказать звонок'&&t!=='Записаться')return;
  e.preventDefault();e.stopImmediatePropagation();
  var d=document.createElement('dialog');d.className='pro-modal';
  d.innerHTML='<form'+(boss?' data-mail="auroradentkg@gmail.com"':'')+'><button type="button" aria-label="Закрыть">×</button><h3>'+(boss?'Письмо директору':'Заказать звонок')+'</h3><input placeholder="Ваше имя" required>'+
    (boss?'<textarea placeholder="Сообщение" rows="5" required></textarea>':'<input type="tel" placeholder="Номер телефона" required>')+
    '<input type="submit" value="'+(boss?'Открыть в почте':'Отправить в WhatsApp')+'"></form>';
  document.body.append(d);
  d.querySelector('button').onclick=function(){d.close()};
  d.addEventListener('close',function(){d.remove()});
  d.showModal();
},true);
addEventListener('DOMContentLoaded',function(){
  var n=document.createElement('nav');n.className='pro-bar';n.setAttribute('aria-label','Быстрая связь');
  n.innerHTML='<a href="tel:+996550687988">Позвонить</a><a href="https://wa.me/996550687988" target="_blank" rel="noopener">WhatsApp</a>';
  document.body.append(n);
});
/* галерея */
addEventListener('load',function(){
  var first=document.querySelector('.vk-slider__item');
  if(first)first.parentNode.classList.add('pro-grid');
});
addEventListener('click',function(e){
  var item=e.target.closest('.vk-slider__item');if(!item)return;
  e.preventDefault();e.stopImmediatePropagation();
  var list=[].slice.call(item.parentNode.querySelectorAll('.vk-slider__item')),i=list.indexOf(item),x0=null;
  var d=document.createElement('dialog');d.className='pro-view';
  d.innerHTML='<img alt="Фото клиники"><button class="x" type="button" aria-label="Закрыть">×</button><button class="l" type="button" aria-label="Назад">‹</button><span></span><button class="r" type="button" aria-label="Вперёд">›</button>';
  function show(n){i=(n+list.length)%list.length;d.querySelector('img').src=list[i].dataset.item_image;d.querySelector('span').textContent=(i+1)+' / '+list.length}
  d.onclick=function(ev){var t=ev.target;if(t.matches('.l'))show(i-1);else if(t.matches('.r'))show(i+1);else if(t.matches('.x')||t===d)d.close()};
  d.onkeydown=function(ev){if(ev.key==='ArrowLeft')show(i-1);if(ev.key==='ArrowRight')show(i+1)};
  d.ontouchstart=function(ev){x0=ev.touches[0].clientX};
  d.ontouchend=function(ev){var dx=ev.changedTouches[0].clientX-x0;if(Math.abs(dx)>50)show(i+(dx<0?1:-1))};
  d.onclose=function(){d.remove();document.body.style.overflow=''};
  document.body.append(d);document.body.style.overflow='hidden';show(i);d.showModal();
},true);

