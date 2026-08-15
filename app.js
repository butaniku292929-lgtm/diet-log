const $ = (s) => document.querySelector(s);
const dateISO = () => new Date().toISOString().slice(0,10);
const fmt = (d) => new Intl.DateTimeFormat('ja-JP',{month:'long',day:'numeric',weekday:'short'}).format(new Date(`${d}T12:00:00`));
let meals = JSON.parse(localStorage.getItem('dietMeals') || '[]');
let weights = JSON.parse(localStorage.getItem('dietWeights') || '[]');
let imageData = '';
$('#mealDate').value = $('#weightDate').value = dateISO();
$('#today').textContent = fmt(dateISO());
const save = () => { localStorage.setItem('dietMeals', JSON.stringify(meals)); localStorage.setItem('dietWeights', JSON.stringify(weights)); };
function getAdvice() {
  const sevenDaysAgo = new Date(); sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6); const since = sevenDaysAgo.toISOString().slice(0,10);
  const recent = meals.filter(m => m.date >= since); const total = recent.reduce((a,m)=>a+m.calories,0); const recordedDays = new Set(recent.map(m=>m.date)).size;
  const text = recent.map(m=>m.note).join(' ').toLowerCase(); const vegetableWords = /野菜|サラダ|キャベツ|レタス|トマト|ほうれん草|ブロッコリー|にんじん|きのこ|玉ねぎ|白菜|豆|根菜/;
  const proteinWords = /肉|魚|鮭|さば|鶏|豚|牛|卵|豆腐|納豆|ヨーグルト|チーズ|ツナ/; const tips = [];
  if (!recent.length) return { title:'まずは一食から', tips:['今週はまだ食事の記録がありません。次の食事を1件だけでも残してみましょう。','写真をこのチャットに送れば、ざっくりカロリーを一緒に考えられます。'] };
  if (recordedDays >= 3 && total / recordedDays > 2400) tips.push('記録した日の平均はやや高めです。次の一食は、主食やおかずを少しだけ軽めにしてみるのもよさそうです。');
  if (recordedDays >= 2 && !vegetableWords.test(text)) tips.push('メモから野菜らしい食材が見つかりませんでした。次の食事にサラダ、具だくさん味噌汁、温野菜などを一品足してみましょう。');
  if (recordedDays >= 2 && !proteinWords.test(text)) tips.push('たんぱく質の記録が少なめに見えます。卵、魚、豆腐、納豆など、取り入れやすいものを一品加えるのがおすすめです。');
  const mealTypes = new Set(recent.map(m=>m.type));
  if (recordedDays >= 3 && mealTypes.has('朝食') && mealTypes.has('昼食') && mealTypes.has('夕食') && !tips.length) tips.push('朝・昼・夜をバランスよく記録できています。この調子で、食べたものを気負わず残していきましょう。');
  if (!tips.length) tips.push('記録を続けられていて素晴らしいです。気になる食事の写真は、このチャットに送って一緒に見ていきましょう。');
  return { title:'今週の食事を見てみました', tips };
}
function showAdvice() { const advice=getAdvice(); $('#adviceTitle').textContent=advice.title; $('#adviceBody').innerHTML=`<p>これは食事メモをもとにした、ざっくりした振り返りです。</p><ul>${advice.tips.map(t=>`<li>${t}</li>`).join('')}</ul>`; $('#adviceModal').classList.remove('hidden'); }
function maybeShowScheduledAdvice() { const day=new Date().getDay(), today=dateISO(); $('#advicePreview').textContent = (day===2||day===5) ? '今日はチェックインの日です。今週の記録を見てみましょう。' : '毎週火曜日・金曜日に、記録をもとに振り返ります。'; if ((day===2||day===5) && localStorage.getItem('dietAdviceSeen')!==today) { showAdvice(); localStorage.setItem('dietAdviceSeen',today); } }
function renderMeals() {
  const today = dateISO(), todays = meals.filter(m => m.date === today), total = todays.reduce((a,m) => a + m.calories, 0);
  $('#todayCalories').textContent = total.toLocaleString();
  $('#mealCount').textContent = todays.length ? `${todays.length}件の食事を記録しました` : 'まだ記録はありません';
  showMealList('#todayList', todays, '今日の食事はまだありません');
  showMealList('#allMeals', [...meals].sort((a,b)=>b.created-a.created), '食事の記録はまだありません');
  renderChart();
}
function showMealList(selector, items, empty) {
  const root = $(selector); root.innerHTML = '';
  if (!items.length) { root.innerHTML = `<p class="empty">${empty}</p>`; return; }
  items.forEach(m => { const el = $('#mealTemplate').content.firstElementChild.cloneNode(true); const img = el.querySelector('.record-image'); if(m.photo) { img.style.backgroundImage=`url(${m.photo})`; } el.querySelector('.record-meta').textContent=`${fmt(m.date)} ・ ${m.type}`; el.querySelector('.record-title').textContent=m.note || '食事メモなし'; el.querySelector('.record-value').textContent=`${m.calories.toLocaleString()} kcal`; el.querySelector('.delete').onclick=()=>{ meals=meals.filter(x=>x.id!==m.id);save();renderMeals();}; root.append(el); });
}
function renderChart() { const root=$('#weekChart'), days=[]; for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push(d.toISOString().slice(0,10));} const values=days.map(d=>meals.filter(m=>m.date===d).reduce((a,m)=>a+m.calories,0)), max=Math.max(...values,1); root.innerHTML=days.map((d,i)=>`<div class="bar-group"><span class="bar-value">${values[i]||''}</span><div class="bar" style="height:${Math.max(values[i]/max*105,2)}px"></div><span class="bar-label">${new Date(d+'T12:00').getDate()}日</span></div>`).join(''); }
function renderWeights() { const root=$('#weightList'); root.innerHTML=''; const items=[...weights].sort((a,b)=>b.date.localeCompare(a.date)); if(!items.length){root.innerHTML='<p class="empty">週に一度、体重を残してみましょう。</p>';return;} items.forEach(w=>{const el=$('#weightTemplate').content.firstElementChild.cloneNode(true);el.querySelector('.record-meta').textContent=fmt(w.date);el.querySelector('.record-value').textContent=`${w.value} kg`;el.querySelector('.delete').onclick=()=>{weights=weights.filter(x=>x.id!==w.id);save();renderWeights();};root.append(el);}); }
$('#mealPhoto').onchange=e=>{ const f=e.target.files[0]; imageData=''; $('#photoPreview').classList.add('hidden'); if(!f)return; const reader=new FileReader(); reader.onload=()=>{imageData=reader.result;$('#photoPreview').src=imageData;$('#photoPreview').classList.remove('hidden');};reader.readAsDataURL(f); };
$('#mealForm').onsubmit=e=>{e.preventDefault();const type=document.querySelector('input[name="mealType"]:checked').value;meals.push({id:crypto.randomUUID(),type,date:$('#mealDate').value,note:$('#mealNote').value.trim(),calories:Number($('#mealCalories').value),photo:imageData,created:Date.now()});save();e.target.reset();$('#mealDate').value=dateISO();document.querySelector('#breakfast').checked=true;imageData='';$('#photoPreview').classList.add('hidden');renderMeals();};
$('#weightForm').onsubmit=e=>{e.preventDefault();weights.push({id:crypto.randomUUID(),date:$('#weightDate').value,value:Number($('#weightValue').value)});save();e.target.reset();$('#weightDate').value=dateISO();renderWeights();};
$('#deleteToday').onclick=()=>{if(confirm('今日の食事記録をすべて削除しますか？')){meals=meals.filter(m=>m.date!==dateISO());save();renderMeals();}};
$('#showAdvice').onclick=showAdvice; $('#closeAdvice').onclick=()=>$('#adviceModal').classList.add('hidden'); $('#adviceDone').onclick=()=>$('#adviceModal').classList.add('hidden');
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab,.view').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(`#${b.dataset.view}`).classList.add('active');});
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js'); renderMeals();renderWeights();maybeShowScheduledAdvice();
