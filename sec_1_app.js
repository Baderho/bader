'use strict';
const $=id=>document.getElementById(id);
const form=$('attendance'), btn=$('send'), statusBox=$('status');
const stars=Array.from(document.querySelectorAll('.stars input'));
const digits=v=>v.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16));
function paint(n){
  stars.forEach((r,i)=>r.parentElement.classList.toggle('on',i<n));
  if(n)$('score').textContent=['','ضعيفة','مقبولة','جيّدة','جيّدة جداً','ممتازة'][n]+' · '+n+' من 5';
}
stars.forEach(r=>r.addEventListener('change',()=>paint(+r.value)));
paint(Number(form.elements.rating.value));
function show(msg,target){
  statusBox.textContent=msg;
  if(target){target.focus();target.setCustomValidity(msg);target.reportValidity();
    target.addEventListener('input',()=>target.setCustomValidity(''),{once:true});}
}
form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(btn.disabled)return;
  const data=Object.fromEntries(new FormData(form));
  data.name=data.name.trim().replace(/\s+/g,' ');
  data.email=data.email.trim().toLowerCase();
  data.phone=digits(data.phone.trim());data.code=digits(data.code.trim());
  if(!/^[\p{L}\p{M} .’'-]+$/u.test(data.name)||data.name.split(' ').filter(p=>/\p{L}/u.test(p)).length<3)
    return show('اكتب اسمك الثلاثي كما تريده على الشهادة.',$('name'));
  if(!/^[a-z0-9_+.'%-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(data.email)||data.email.includes('..')||/^[.]|[.]@/.test(data.email))
    return show('راجع عنوان البريد الإلكتروني.',$('email'));
  if(!/^\+?[0-9 ()-]{7,25}$/.test(data.phone)||!/^\d{7,15}$/.test(data.phone.replace(/\D/g,'')))
    return show('أدخل رقم هاتف صحيحاً.',$('phone'));
  const url=String(window.ATTENDANCE_URL||'').trim();
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[a-z0-9_-]+\/exec$/i.test(url))
    return show('رابط التسجيل غير مفعّل بعد. تواصل مع منظم الورشة.');
  btn.disabled=true;btn.textContent='جارٍ تثبيت الحضور وتجهيز الشهادة…';
  form.setAttribute('aria-busy','true');statusBox.className='busy';show('يرجى إبقاء الصفحة مفتوحة لحين تأكيد التسجيل.');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),90000);
  try{
    const response=await fetch(url,{method:'POST',body:new URLSearchParams(data),credentials:'omit',redirect:'follow',signal:controller.signal});
    if(!response.ok)throw Error('HTTP');
    const r=await response.json();
    if(!r.ok){show(r.message||'تعذّر التسجيل. حاول مرة أخرى.');return;}
    if(!r.certificate || !['sent','pending','review'].includes(r.delivery))throw Error('Unexpected version');
    $('info').textContent=({sent:'شكراً لمشاركتك! أرسلنا شهادة PDF إلى:',pending:'حفظنا حضورك. شهادتك بانتظار الإرسال إلى:',review:'حفظنا حضورك، لكن لم يتأكد إرسال الشهادة إلى:'})[r.delivery];
    $('recipient').textContent=data.email;$('serial').textContent=r.certificate;
    $('help').textContent=({sent:'إذا لم تجد الرسالة، راجع مجلد الرسائل غير المرغوب فيها. احتفظ برقم الشهادة لأي استفسار.',pending:'لا داعي للتسجيل مرة أخرى. إذا تأخرت الرسالة، تواصل مع فريق رقيم واذكر رقم الشهادة.',review:'تواصل مع فريق رقيم برقم الشهادة لمتابعة الإرسال. لا داعي للتسجيل مرة أخرى.'})[r.delivery];
    form.reset();form.hidden=true;$('success').hidden=false;$('success').focus({preventScroll:true});window.scrollTo(0,0);
  }catch(err){show('تعذّر تأكيد النتيجة. راجع بريدك ثم أعد المحاولة بالبريد نفسه. لن تُنشأ شهادة ثانية.');}
  finally{clearTimeout(timer);statusBox.className='';form.removeAttribute('aria-busy');btn.disabled=false;btn.textContent='تأكيد الحضور وإرسال الشهادة';}
});
btn.disabled=false;
