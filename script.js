const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
if(menuToggle && navLinks){
  menuToggle.addEventListener('click',()=>{
    const open = navLinks.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.innerHTML = open ? '×' : '☰';
  });
  navLinks.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded','false');
    menuToggle.innerHTML='☰';
  }));
}
const observer = new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}
  });
},{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());

const WHATSAPP_NUMBER = '918429540902'; // General enquiries WhatsApp
const CAREER_WHATSAPP_NUMBER = '919076544575'; // Career applications: 9076544575
// GOOGLE SHEETS SETUP: paste the deployed Apps Script Web App URL ending in /exec below.
// The URL is required; without it the website cannot write to Google Sheets.
const GOOGLE_SHEETS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbxFDfEjXdqmBqMYsPTKlndPRigUS1n1rUdRVh9ZznAFae_quRtKOaNw3SC-6VIH8toKiQ/exec';
function saveToGoogleSheet(payload){
  if(!GOOGLE_SHEETS_WEB_APP_URL || GOOGLE_SHEETS_WEB_APP_URL.includes('PASTE_YOUR_')) {
    console.error('IAW Google Sheets is not connected. Add the deployed /exec URL to script.js.');
    return false;
  }
  const record = { ...payload, page_url: window.location.href, submitted_at: new Date().toISOString() };
  try {
    // text/plain is a simple cross-origin request; Apps Script receives it in e.postData.contents.
    fetch(GOOGLE_SHEETS_WEB_APP_URL, {
      method: 'POST', mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(record)
    }).then(() => console.info('IAW lead submission request sent. Verify the Google Sheet for the saved row.'))
      .catch(err => console.error('Google Sheets submission failed:', err));
    return true;
  } catch(err) {
    console.error('Google Sheets submission failed:', err);
    return false;
  }
}
function openWhatsAppWithMessage(message){
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

const enquiryForm = document.querySelector('#enquiry-form');
if(enquiryForm){
  enquiryForm.addEventListener('submit',e=>{
    e.preventDefault();
    const data = new FormData(enquiryForm);
    const message = `Website Enquiry - Indian Auto Wheels\\nName: ${data.get('name') || ''}\\nPhone: ${data.get('phone') || ''}\\nEmail: ${data.get('email') || 'Not provided'}\\nLocation: ${data.get('location') || 'Not provided'}\\nProduct / Service: ${data.get('product') || ''}\\nRequirements: ${data.get('message') || 'Not provided'}`;
    saveToGoogleSheet({form_type:'Contact / Request a Quote', name:data.get('name') || '', phone:data.get('phone') || '', email:data.get('email') || '', location:data.get('location') || '', product:data.get('product') || '', message:data.get('message') || ''});
    const status = document.querySelector('#form-status');
    if(status) status.textContent='Your enquiry details have been prepared. WhatsApp will open; press Send there to complete the enquiry. Sheet saving requires the Google Sheets connection to be configured.';
    openWhatsAppWithMessage(message);
  });
}


// Homepage banner slider: four editable image slides, automatic rotation and manual controls.
(function(){
  const slider=document.querySelector('.hero-slider');
  if(!slider) return;
  const slides=[...slider.querySelectorAll('.hero-slide')];
  const dots=[...slider.querySelectorAll('.hero-dots button')];
  const prev=slider.querySelector('.hero-prev');
  const next=slider.querySelector('.hero-next');
  if(!slides.length) return;
  let index=0, timer=null;
  function show(n){
    index=(n+slides.length)%slides.length;
    slides.forEach((slide,i)=>slide.classList.toggle('active',i===index));
    dots.forEach((dot,i)=>dot.classList.toggle('active',i===index));
  }
  function restart(){if(timer) clearInterval(timer);timer=setInterval(()=>show(index+1),5500);}
  if(prev) prev.addEventListener('click',()=>{show(index-1);restart();});
  if(next) next.addEventListener('click',()=>{show(index+1);restart();});
  dots.forEach((dot,i)=>dot.addEventListener('click',()=>{show(i);restart();}));
  slider.addEventListener('mouseenter',()=>{if(timer)clearInterval(timer);});
  slider.addEventListener('mouseleave',restart);
  show(0);restart();
})();

const careerForm = document.querySelector('#career-form');
if(careerForm){
  careerForm.addEventListener('submit', async e=>{
    e.preventDefault();
    const data = new FormData(careerForm);
    const cvInput = document.querySelector('#career-cv');
    const cvFile = cvInput && cvInput.files && cvInput.files[0] ? cvInput.files[0] : null;
    const cvName = cvFile ? cvFile.name : 'Not selected';
    const status = document.querySelector('#career-status');
    if (!cvFile) { if(status) status.textContent = 'Please select your CV file.'; return; }
    if (!/\.(pdf|doc|docx)$/i.test(cvFile.name)) { if(status) status.textContent = 'Please upload a PDF, DOC, or DOCX file.'; return; }
    if (cvFile.size > 5 * 1024 * 1024) { if(status) status.textContent = 'CV file must be 5 MB or smaller.'; return; }
    const message = `CAREER APPLICATION - Indian Auto Wheels\nName: ${data.get('name') || ''}\nMobile: ${data.get('phone') || ''}\nEmail: ${data.get('email') || ''}\nPosition: ${data.get('position') || ''}\nLocation: ${data.get('location') || 'Not provided'}\nExperience: ${data.get('experience') || 'Not provided'}\nAbout: ${data.get('message') || 'Not provided'}\nCV file: ${cvName}\n\n`;
    window.open(`https://wa.me/${CAREER_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    if(status) status.textContent = 'Uploading CV to Google Drive and saving application details. Please keep this page open for a moment.';
    try {
      const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Could not read CV file.')); reader.readAsDataURL(cvFile); });
      const cvBase64 = String(dataUrl).split(',')[1];
      const saved = saveToGoogleSheet({form_type:'Career Application', name:data.get('name') || '', phone:data.get('phone') || '', email:data.get('email') || '', position:data.get('position') || '', location:data.get('location') || '', experience:data.get('experience') || '', message:data.get('message') || '', cv_filename:cvName, cv_mime_type:cvFile.type || 'application/octet-stream', cv_base64:cvBase64});
      if(status) status.textContent = saved ? 'CV upload request sent. Check the Website Leads sheet for the CV Drive Link. WhatsApp is open; press Send there if needed.' : 'WhatsApp is open, but Google Sheets is not connected. Configure the Web App URL to save the CV to Drive.';
    } catch(err) { console.error('CV upload error:', err); if(status) status.textContent = 'Could not prepare CV upload. Please try again or contact HR.'; }
  });
}

// Preselect callback request when arriving from the persistent callback action.
(function(){
  if(!window.location.search.includes('callback=1')) return;
  const product=document.querySelector('#product');
  if(product){ product.value='Request a Callback'; }
  const quote=document.querySelector('#quote');
  if(quote) setTimeout(()=>quote.scrollIntoView({behavior:'smooth',block:'start'}),100);
})();
// Product-specific enquiry shortcuts can pass ?product=Product%20Name to the quote page.
(function(){
  const params=new URLSearchParams(window.location.search);
  const requested=params.get('product');
  const product=document.querySelector('#product');
  if(requested && product){
    const option=[...product.options].find(o=>o.text.trim().toLowerCase()===requested.trim().toLowerCase());
    if(option) product.value=option.value || option.text;
  }
})();


// Quick callback and vehicle enquiry modal. Form details are sent via WhatsApp after user submits.
(function(){
  const modal=document.getElementById('enquiry-modal');
  const form=document.getElementById('quick-enquiry-form');
  if(!modal || !form) return;
  const title=modal.querySelector('#enquiry-modal-title');
  const typeInput=modal.querySelector('#quick-enquiry-type');
  const productSelect=modal.querySelector('#quick-product');
  const status=modal.querySelector('#quick-form-status');
  function openModal(type, product){
    const isQuotation=type==='quotation';
    const isCallback=type==='callback';
    title.textContent=isQuotation?'Get a Trailer Quotation':'Request a Callback';
    typeInput.value=isQuotation?'Trailer Quotation':'Request a Callback';
    productSelect.required=isQuotation;
    if(isQuotation) productSelect.value='';
    if(product){
      let decoded=product;
      try{decoded=decodeURIComponent(product.replace(/\+/g,' '));}catch(e){}
      const match=[...productSelect.options].find(o=>o.text.trim().toLowerCase()===decoded.trim().toLowerCase());
      if(match) productSelect.value=match.value;
      else if(decoded) {
        const alt=[...productSelect.options].find(o=>o.text.toLowerCase().includes(decoded.toLowerCase().replace(/s$/,'')));
        if(alt) productSelect.value=alt.value;
      }
    } else if(!isQuotation) productSelect.value='';
    status.textContent='';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden','false');
    document.body.classList.add('modal-open');
    setTimeout(()=>modal.querySelector('#quick-name').focus(),80);
  }
  function closeModal(){
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden','true');
    document.body.classList.remove('modal-open');
  }
  document.querySelectorAll('[data-open-enquiry]').forEach(link=>link.addEventListener('click',e=>{
    e.preventDefault(); openModal(link.dataset.openEnquiry,link.dataset.product||'');
  }));
  modal.querySelectorAll('[data-close-enquiry]').forEach(el=>el.addEventListener('click',closeModal));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('is-open'))closeModal();});
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const d=new FormData(form);
    const message=[
      'Website '+d.get('enquiry_type')+' - Indian Auto Wheels',
      'Name: '+(d.get('name')||''),
      'Mobile: '+(d.get('phone')||''),
      'Location: '+(d.get('location')||'Not provided'),
      'Vehicle / Product: '+(d.get('product')||'Not specified'),
      'Requirements: '+(d.get('message')||'Not provided'),
      'Website: https://indianautowheels.com'
    ].join('\n');
    saveToGoogleSheet({form_type:d.get('enquiry_type')||'Quick Enquiry', name:d.get('name')||'', phone:d.get('phone')||'', location:d.get('location')||'', product:d.get('product')||'', message:d.get('message')||''});
    const url='https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(message);
    const win=window.open(url,'_blank','noopener,noreferrer');
    if(!win) status.textContent='Your browser blocked the WhatsApp tab. Please allow pop-ups and submit again.';
    else {status.textContent='WhatsApp opened with your details. Please press Send in WhatsApp to complete the enquiry.'; closeModal();}
  });
})();
