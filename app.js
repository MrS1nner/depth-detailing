const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]

// Услуги, классы автомобилей и примеры работ
const services=[
['Полировка кузова','Замеряем толщину лака и подбираем абразив. Убираем мелкие риски и следы моек, возвращаем отражениям чёткость.',24000,10],
['Керамическое покрытие','Обезжириваем чистый кузов, наносим керамический состав и выдерживаем его в боксе. Покрытие облегчает регулярную мойку.',32000,14],
['Защитная плёнка','Оклеиваем капот, передний бампер, крылья и зеркала прозрачным полиуретаном. Проверяем края и прилегание на изгибах.',98000,20],
['Химчистка салона','Подбираем средства под кожу, ткань и пластик. Очищаем сиденья, ковры и обшивку, затем просушиваем салон.',16000,8],
['Антидождь','Удаляем налёт со стёкол, обезжириваем поверхность и наносим гидрофобный состав на лобовое и передние боковые стёкла.',4000,2]]
const types=['Купе / спорткар','Седан','Кроссовер','Внедорожник']
const cases=[
['Ferrari 296 GTB',0,[0,1],'Убрать следы контактных моек с красного лака и сохранить глубину цвета.','Провели коррекцию лака в два этапа, обезжирили кузов и нанесли керамику.','Под линейным светом видны ровные отражения без круговых рисок.'],
['Mercedes-AMG GT',0,[2],'Защитить переднюю часть автомобиля от сколов на трассе.','Раскроили прозрачную плёнку по деталям, оклеили переднюю часть и корпуса зеркал.','Плёнка повторяет изгибы бампера, серебристый металлик сохраняет исходный оттенок.'],
['Range Rover Sport',3,[3,1],'Вернуть светлой коже матовую фактуру и упростить уход за белым кузовом.','Очистили кожу и ковры, просушили салон. На подготовленный кузов нанесли керамическое покрытие.','На сиденьях исчез засаленный блеск, вода собирается на кузове в капли.']]

// Расчёт стоимости и срока
const rub=n=>Math.round(n).toLocaleString('ru-RU')+' ₽', hours=n=>n+' ч'
function estimate(c,ids){let price=0,time=0
  for(let id of ids){const [,,p,t]=services[id];price+=Math.round(p*(id===4?1:[1.125,1,1.25,1.5][c])/500)*500;time+=id===4?t:Math.ceil(t*[1.1,1,1.2,1.4][c])}
  return {price,time}}
const names=ids=>Array.from(ids,i=>services[i][0]).join(' + ')
let car=0,selected=new Set(),current=0,version=0,frame,amount=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function buttons(root,items,style,callback){
  $(root).innerHTML=items.map((name,i)=>'<button class="'+style+'">'+name+'</button>').join('')
  $$(root+' button').forEach((btn,i)=>btn.onclick=()=>callback(i,btn))}
function pressed(root,test){$$(root+' button').forEach((b,i)=>{b.classList.toggle('selected',test(i));b.setAttribute('aria-pressed',test(i))})}

// Витрина услуг
const serviceImages=new Map()
const process=$('#process')
function serviceImage(i){
  if(!serviceImages.has(i)){
    const img=new Image()
    img.alt=services[i][0];img.width=588;img.height=428;img.sizes='(max-width:760px) 90vw,45vw'
    const ready=new Promise((resolve,reject)=>{
      img.onload=()=>resolve(img);img.onerror=reject
      img.srcset='images/s'+i+'-360.webp 360w, images/s'+i+'-588.webp 588w';img.src='images/s'+i+'-588.webp'
    }).then(async image=>{
      if(image.decode)try{await image.decode()}catch{if(!image.naturalWidth)throw Error('Image unavailable')}
      return image
    }).catch(error=>{serviceImages.delete(i);throw error})
    serviceImages.set(i,ready)
  }
  return serviceImages.get(i)
}
buttons('#tabs',services.map(([name],i)=>'<small>0'+(i+1)+'</small><span>'+name+'</span><i></i>'),'row',async(i,b)=>{
  const v=++version
  $$('#tabs button').forEach(btn=>btn.classList.toggle('pending',btn===b&&i!==current))
  process.setAttribute('aria-busy',String(i!==current))
  if(i===current){const img=process.lastElementChild;img.getAnimations().forEach(a=>a.cancel());process.replaceChildren(img);return}
  try{
    const img=await serviceImage(i)
    if(v!==version)return
    const old=process.lastElementChild
    old?.getAnimations().forEach(a=>a.cancel())
    process.replaceChildren(old,img)
    current=i;detail()
    if(!reduced.matches){
      const animation=img.animate([{opacity:.15},{opacity:1}],{duration:400,easing:'ease-out'})
      await animation.finished.catch(()=>{})
    }
    if(v===version)process.replaceChildren(img)
  }catch{
    // Keep the last fully loaded service rather than showing mismatched content.
  }finally{
    if(v===version){process.setAttribute('aria-busy','false');$$('#tabs button').forEach(btn=>btn.classList.remove('pending'))}
  }
})
$$('#tabs button').forEach((b,i)=>{
  for(const event of ['pointerenter','focus'])b.addEventListener(event,()=>serviceImage(i).catch(()=>{}),{once:true})
})
function detail(){
  pressed('#tabs',i=>i===current)
  let {price,time}=estimate(car,[current])
  $('#details').innerHTML='<p>'+services[current][1]+'</p><div class="facts">'+rub(price)+' <span>'+hours(time)+'</span></div><small>'+types[car]+'</small><br><a href="#calc" class="link">'+(selected.has(current)?'К расчёту':'Добавить в расчёт')+' <i></i></a>'
  $('#details a').onclick=()=>{selected.add(current);update()}}

// Калькулятор
buttons('#classes',types,'',i=>{car=i;update()})
buttons('#choices',services.map(([name])=>'<span>'+name+'</span><small></small>'),'row',i=>{if(selected.has(i))selected.delete(i);else selected.add(i);update()})
function update(){
  pressed('#classes',i=>i===car);pressed('#choices',i=>selected.has(i))
  $$('#choices small').forEach((s,i)=>s.textContent=rub(estimate(car,[i]).price))
  const {price,time}=estimate(car,selected)
  $('#summary').textContent=selected.size?types[car]+' · '+names(selected):'Выберите одну или несколько услуг'
  $('#term').textContent=time?'Срок работ — '+hours(time):'Срок зависит от выбранных услуг'
  $('aside button').disabled=!selected.size
  cancelAnimationFrame(frame)
  let start=performance.now(),from=amount
  function tick(t){let k=reduced.matches?1:Math.max(0,Math.min(1,(t-start)/430));amount=from+(price-from)*(1-(1-k)**3);$('#price').textContent=rub(amount);if(k<1)frame=requestAnimationFrame(tick)}
  tick(start);detail()}
update()

// Сравнение до и после
const slider=$('.comparison input')
function compare(){
  let x=+slider.value,box=slider.parentElement,w=box.clientWidth
  box.style.setProperty('--split',x+'%')
  $('.rail strong').style.left=Math.max(28-x*w/100,Math.min(0,w-28-x*w/100))+'px'
  $$('.comparison span').forEach((s,i)=>s.hidden=(i?100-x:x)*w/100<100)
  slider.setAttribute('aria-valuetext',x+'% до полировки')}
slider.oninput=compare;window.addEventListener('resize',compare);compare()

// Модальные окна и мобильное меню
document.addEventListener('keydown',e=>{if(e.key==='Tab')document.documentElement.classList.add('keyboard-nav')},true)
document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('keyboard-nav'),true)
const dialog=$('dialog'),panel=$('#panel')
let back,closing=false
function openModal(html){
  back=document.activeElement;panel.innerHTML=html;document.documentElement.style.overflow='hidden';dialog.showModal();dialog.scrollTop=0}
function closeModal(next){
  if(closing)return
  closing=true;dialog.classList.add('out')
  setTimeout(()=>{dialog.close();dialog.classList.remove('out');document.documentElement.style.overflow='';panel.innerHTML='';closing=false;back?.focus({preventScroll:true});if(next)next()},reduced.matches?0:200)}
$('.close').onclick=()=>closeModal()
dialog.oncancel=e=>{e.preventDefault();closeModal()}
dialog.onclick=e=>{if(e.target===dialog)closeModal()}
$('#burger').onclick=()=>{openModal($('header nav').outerHTML);$$('#panel a').forEach(a=>a.onclick=e=>{e.preventDefault();closeModal(()=>location.hash=a.hash)})}

// Галерея работ
buttons('#projects',cases.map(([model,c,ids],i)=>'<div><img loading="lazy" width="1240" height="411" data-src="images/p'+i+'-640.webp" data-srcset="images/p'+i+'-640.webp 640w, images/p'+i+'-1240.webp 1240w" sizes="'+(i?'(max-width:760px) 90vw,44vw':'90vw')+'" alt=""></div><div class="caseLine">'+model+'<i></i></div><small>'+names(ids)+'</small>'),'project photo reveal',i=>{
  let [model,c,ids,task,work,result]=cases[i],{price,time}=estimate(c,ids)
  openModal('<h2>'+model+'</h2><img id="gallery" alt="'+model+'" src="images/p'+i+'-1240.webp"><div class="controls"><button aria-label="Назад">←</button><small aria-live="polite"></small><button aria-label="Вперёд">→</button></div><p><strong>Задача. </strong>'+task+'</p><p><strong>Работы. </strong>'+work+'</p><p><strong>Результат. </strong>'+result+'</p><div class="facts">'+rub(price)+' · '+hours(time)+'</div><button class="btn">Рассчитать такой комплекс <i></i></button>')
  const pics=['images/p'+i+'-1240.webp','images/d'+i+'.webp'],img=$('#gallery')
  let index=0,x
  function change(n){index=(index+n+pics.length)%pics.length;img.src=pics[index];img.alt=index?['Оптика и крыло','Зеркало и дверь','Кожаный салон'][i]:model;$('.controls small').textContent=(index+1)+' / '+pics.length+' · '+img.alt}
  change(0)
  $$('.controls button').forEach((b,k)=>b.onclick=()=>change(k?1:-1))
  const transfer=$('#panel .btn')
  let startPoint
  transfer.ontouchstart=e=>{startPoint=e.touches.length===1?e.touches[0]:null}
  transfer.ontouchend=e=>{
    const end=e.changedTouches[0]
    if(startPoint&&e.cancelable&&Math.hypot(end.clientX-startPoint.clientX,end.clientY-startPoint.clientY)<8){
      e.preventDefault()
      transfer.click()
  }}
  img.ontouchstart=e=>x=e.touches[0].clientX
  img.ontouchend=e=>{let d=x-e.changedTouches[0].clientX;if(Math.abs(d)>40)change(Math.sign(d))}
  $('#panel .btn').onclick=()=>{car=c;selected=new Set(ids);update();closeModal(()=>$('#calc').scrollIntoView())}
})
dialog.addEventListener('keydown',e=>{if($('#gallery')&&['ArrowLeft','ArrowRight'].includes(e.key))$$('.controls button')[+(e.key==='ArrowRight')].click()})

// Демонстрационная запись
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Yekaterinburg'}).format(new Date())
$$('.book').forEach(b=>b.onclick=()=>{
  if(!selected.size){$('#calc').scrollIntoView();$('#classes button.selected').focus({preventScroll:true});return}
  let {price,time}=estimate(car,selected),info=types[car]+' · '+names(selected)+'<br>'+rub(price)+' · '+hours(time)
  openModal('<h2>Запись в студию</h2><p>'+info+'</p><form novalidate>'+['Имя','Телефон','Автомобиль','Желаемая дата'].map((title,i)=>'<label>'+title+(i===3?'<span class="date-field">':'')+'<input required aria-describedby="err'+i+'" '+['autocomplete="name" maxlength="64"','type="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" maxlength="24"','placeholder="Марка и модель" maxlength="80"','type="date" min="'+today()+'"'][i]+'>'+(i===3?'<span class="date-value" aria-hidden="true"></span></span>':'')+'<span id="err'+i+'"></span></label>').join('')+'<button class="btn">Подтвердить запись <i></i></button><small>Демозапись без отправки данных и бронирования.</small></form>')
  let inputs=$$('form input')
  const dateInput=inputs[3],dateValue=$('.date-value')
  const syncDate=()=>{dateValue.textContent=dateInput.value?dateInput.value.split('-').reverse().join('.'):'дд.мм.гггг';dateValue.classList.toggle('empty',!dateInput.value)}
  dateInput.addEventListener('input',syncDate);dateInput.addEventListener('change',syncDate);syncDate()
  function check(el,i){
    let v=el.value.trim(),error=['Введите имя буквами','Введите российский номер с кодом +7 или 8','Укажите марку и модель','Выберите сегодняшнюю или будущую дату'][i]
    let ok=[/^[\p{L}][\p{L} ’\x27-]+$/u.test(v),/^[+\d ()-]+$/.test(v)&&/^[78]\d{10}$/.test(v.replace(/\D/g,'')),v.length>=2&&/\p{L}/u.test(v),v>=today()&&el.validity.valid][i]
    el.setAttribute('aria-invalid',!ok);$('#err'+i).textContent=ok?'':error;return ok}
  inputs.forEach((el,i)=>{el.onblur=()=>check(el,i);el.oninput=()=>{if(el.hasAttribute('aria-invalid'))check(el,i)}})
  $('form').onsubmit=e=>{e.preventDefault();let valid=inputs.map(check);if(valid.includes(false)){inputs[valid.indexOf(false)].focus();return}
    let [name,phone,model,date]=inputs.map(el=>el.value.trim())
    panel.innerHTML='<h2 tabindex="-1">Демозапись оформлена</h2><p></p><p>'+info+'</p><p>Данные не отправлены. Реальное время в студии не забронировано.</p><button class="btn">Готово</button>'
    $('#panel p').textContent=[name,phone,model,date.split('-').reverse().join('.')].join(' · ')
    $('#panel button').onclick=()=>closeModal();dialog.scrollTop=0;$('#panel h2').focus()}
})

// Анимации при прокрутке
const blocks=$$('.reveal')
let last=scrollY,queued=false
function reveal(){
  queued=false;let up=scrollY<last;last=scrollY;let k=0
  for(const el of blocks){
    let r=el.getBoundingClientRect()
    if(r.top>=innerHeight){el.classList.remove('shown');el.classList.add('waiting')}
    else if(el.classList.contains('waiting')&&(up||innerHeight-r.top>=Math.min(innerHeight,r.height)*.18||scrollY+innerHeight>=document.documentElement.scrollHeight-1)){
      el.classList.remove('waiting')
      if(!up&&r.bottom>0){el.style.setProperty('--delay',k++*.12+'s');el.classList.add('shown')}
}}}
function schedule(){if(!queued){queued=true;requestAnimationFrame(reveal)}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);reveal()


// Отложенная загрузка фотографий
const deferred=new IntersectionObserver(entries=>{
  for(const {target:img,isIntersecting} of entries)if(isIntersecting){
    img.srcset=img.dataset.srcset;img.src=img.dataset.src;deferred.unobserve(img)
}},{rootMargin:'380px'})
$$('img[data-src]').forEach(img=>deferred.observe(img))

