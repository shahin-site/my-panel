// Student Manager Fixed Version with CSV BOM for Excel + WhatsApp Support Link
const STORAGE_KEY = 'vs_students_list_fixed';
let editIndex = null;

function $(id){ return document.getElementById(id); }

function loadStudents(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch(e){ return []; }
}

function saveStudents(list){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  renderTable();
}

function renderTable(){
  const tbody = $('studentsTable').querySelector('tbody');
  tbody.innerHTML = '';
  let list = loadStudents();

  const q = $('searchBox').value.trim().toLowerCase();
  const levelFilter = $('filterLevel').value;
  const paymentFilter = $('filterPayment').value;

  list = list.filter(s=>{
    let ok=true;
    if(q){ ok=(s.name+''+s.phone).toLowerCase().includes(q); }
    if(ok && levelFilter){ ok = s.level===levelFilter; }
    if(ok && paymentFilter){
      const balance=(s.totalFee||0)-(s.paid||0);
      if(paymentFilter==='settled') ok=balance===0;
      if(paymentFilter==='debt') ok=balance>0;
    }
    return ok;
  });

  list.forEach((s,i)=>{
    const balance = (s.totalFee||0)-(s.paid||0);
    const tr=document.createElement('tr');
    tr.innerHTML=`
      <td>${i+1}</td>
      <td>${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.phone)}</td>
      <td>${escapeHtml(s.level)}</td>
      <td>${s.doneSessions||0}/${s.totalSessions||0}</td>
      <td>${formatNumber(s.totalFee)}</td>
      <td>${formatNumber(s.paid)}</td>
      <td>${formatNumber(balance)}</td>
      <td>${escapeHtml(s.notes)}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary" data-action="edit" data-i="${s.createdAt}">ویرایش</button>
        <button class="btn btn-sm btn-outline-danger" data-action="delete" data-i="${s.createdAt}">حذف</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function formatNumber(n){ return (n||n===0)?Number(n).toLocaleString('fa-IR'):""; }
function escapeHtml(text){ if(!text && text!==0) return ''; return String(text).replace(/[&<>"]'/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

// Add/Edit/Delete
document.addEventListener('click', e=>{
  const btn=e.target.closest('button');
  if(!btn) return;
  const action=btn.dataset.action;
  const id=btn.dataset.i;
  if(action==='edit') startEdit(id);
  if(action==='delete') deleteItem(id);
});

function startEdit(id){
  const s = loadStudents().find(st=>st.createdAt===id);
  if(!s) return;
  editIndex=id;
  $('name').value=s.name;
  $('phone').value=s.phone;
  $('level').value=s.level;
  $('totalSessions').value=s.totalSessions;
  $('doneSessions').value=s.doneSessions;
  $('totalFee').value=s.totalFee;
  $('paid').value=s.paid;
  $('notes').value=s.notes;
  $('saveBtn').textContent='ذخیره تغییرات';
  window.scrollTo({top:0, behavior:'smooth'});
}

function deleteItem(id){
  if(!confirm('آیا مطمئن هستید که این هنرجو حذف شود؟')) return;
  let list=loadStudents();
  list=list.filter(st=>st.createdAt!==id);
  saveStudents(list);
  showMessage("❌ هنرجو حذف شد", "danger");
}

document.getElementById('studentForm').addEventListener('submit', e=>{
  e.preventDefault();
  if(!$('name').value.trim()){
    showMessage("❌ لطفاً نام هنرجو را وارد کنید", "danger");
    return;
  }
  const student={
    name:$('name').value.trim(),
    phone:$('phone').value.trim(),
    level:$('level').value,
    totalSessions:Number($('totalSessions').value)||0,
    doneSessions:Number($('doneSessions').value)||0,
    totalFee:Number($('totalFee').value)||0,
    paid:Number($('paid').value)||0,
    notes:$('notes').value.trim(),
    createdAt: editIndex || new Date().toISOString()
  };
  let list=loadStudents();
  if(editIndex){
    list=list.map(st=>st.createdAt===editIndex?student:st);
    editIndex=null;
    $('saveBtn').textContent='افزودن / ذخیره';
  } else { list.push(student); }
  saveStudents(list);
  clearForm();
  showMessage("✅ هنرجو ذخیره شد", "success");
});

function clearForm(){
  editIndex=null;
  $('studentForm').reset();
  $('saveBtn').textContent='افزودن / ذخیره';
}

$('clearForm').addEventListener('click', clearForm);

// Clear All
$('clearAll').addEventListener('click', ()=>{
  if(confirm("آیا می‌خواهید همه داده‌ها پاک شود؟")){
    localStorage.removeItem(STORAGE_KEY);
    renderTable();
    showMessage("❌ همه داده‌ها پاک شد", "danger");
  }
});

// Export CSV with BOM for Excel
$('exportCsv').addEventListener('click', ()=>{
  const list=loadStudents();
  if(!list.length){ showMessage("❌ هیچ داده‌ای برای خروجی وجود ندارد","danger"); return; }
  const header=['نام','تلفن','سطح','جلسات_برگزار','جلسات_کل','هزینه_کل','پرداخت_شده','مانده','توضیحات','تاریخ_افزودن'];
  const rows=list.map(s=>[s.name,s.phone,s.level,s.doneSessions,s.totalSessions,s.totalFee,s.paid,(s.totalFee-s.paid),s.notes,s.createdAt]);
  const csv=[header,...rows].map(r=>r.map(cell=>`"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob=new Blob(["\uFEFF"+csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download='students_export.csv'; a.click();
  URL.revokeObjectURL(url);
  showMessage("✅ خروجی CSV آماده شد", "success");
});

function showMessage(text,type){
  const msg=$('message');
  msg.textContent=text;
  msg.className=`mt-2 text-${type}`;
}

['searchBox','filterLevel','filterPayment'].forEach(id=>{
  $(id).addEventListener('input', renderTable);
  $(id).addEventListener('change', renderTable);
});

renderTable();

// WhatsApp Support Link (bottom-left button)
const waButton=document.createElement('a');
waButton.href='https://wa.me/989116374126';
waButton.target='_blank';
waButton.textContent='پشتیبانی واتساپ';
waButton.style.position='fixed';
waButton.style.bottom='15px';
waButton.style.left='15px';
waButton.style.backgroundColor='#25D366';
waButton.style.color='white';
waButton.style.padding='10px 15px';
waButton.style.borderRadius='30px';
waButton.style.fontWeight='bold';
waButton.style.textDecoration='none';
waButton.style.boxShadow='0 2px 6px rgba(0,0,0,0.2)';
document.body.appendChild(waButton);