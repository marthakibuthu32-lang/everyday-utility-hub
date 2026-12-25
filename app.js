const $ = (id) => document.getElementById(id);
const money = (n) => new Intl.NumberFormat('en-KE', {style:'currency',currency:'KES'}).format(Number.isFinite(n) ? n : 0);
const safeNumber = (el) => { const n = Number($(el).value); return Number.isFinite(n) ? n : 0; };
let calcHistory = JSON.parse(localStorage.getItem('euh-calc-history') || '[]');
let expenses = JSON.parse(localStorage.getItem('euh-expenses') || '[]');
let toastTimer;

function toast(message) {
  const el = $('toast'); el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}
function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { toast('Could not save on this device.'); } }
function showTool(name) {
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.tool === name));
  document.querySelectorAll('.tool-view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  const info = {
    calculator:['QUICK MATH','Calculator','＋'], converter:['EVERYDAY CONVERSIONS','Unit converter','↔'],
    percentage:['QUICK MATH','Percentage tools','%'], date:['TIME & DATE','Date and time','◷'],
    budget:['PERSONAL FINANCE','Money tools','KSh'], text:['WRITING TOOLS','Text tools','Aa']
  }[name];
  $('tool-kicker').textContent=info[0]; $('tool-title').textContent=info[1]; $('tool-icon').textContent=info[2];
}
document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => showTool(b.dataset.tool)));

function calculate() {
  const expr = $('calc-display').value.trim();
  if (!expr) return toast('Enter a calculation first.');
  if (!/^[0-9+\-*/().%\s]+$/.test(expr)) return toast('Use numbers and basic operators only.');
  try {
    const normalized = expr.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
    const result = Function(`"use strict"; return (${normalized});`)();
    if (!Number.isFinite(result)) throw new Error();
    const rounded = Number(result.toFixed(10));
    $('calc-result').textContent = rounded.toLocaleString('en-KE');
    calcHistory.unshift({expr, result:rounded}); calcHistory = calcHistory.slice(0,8);
    save('euh-calc-history',calcHistory); renderHistory();
  } catch { toast('That calculation is not valid.'); }
}
$('calculate-btn').addEventListener('click',calculate);
$('calc-display').addEventListener('keydown',e=>{if(e.key==='Enter')calculate();});
document.querySelectorAll('[data-key]').forEach(b=>b.addEventListener('click',()=>{
  const key=b.dataset.key, input=$('calc-display');
  if(key==='clear') input.value=''; else if(key==='back') input.value=input.value.slice(0,-1); else input.value+=key;
  input.focus();
}));
function renderHistory(){
  const list=$('calc-history'); list.innerHTML='';
  if(!calcHistory.length){list.innerHTML='<li class="empty">Your recent calculations will appear here.</li>';return;}
  calcHistory.forEach(item=>{const li=document.createElement('li');const a=document.createElement('span');a.textContent=item.expr;const b=document.createElement('strong');b.textContent=Number(item.result).toLocaleString('en-KE');li.append(a,b);list.append(li);});
}
$('clear-history').addEventListener('click',()=>{calcHistory=[];save('euh-calc-history',calcHistory);renderHistory();});
$('copy-result').addEventListener('click',()=>copyText($('calc-result').textContent));

const units={
 length:{m:1,km:1000,cm:.01,mm:.001,ft:.3048,in:.0254,mi:1609.344},
 weight:{kg:1,g:.001,mg:.000001,lb:.45359237,oz:.028349523125,tonne:1000},
 volume:{L:1,mL:.001,m3:1000,gal:3.785411784,cup:.2365882365},
 temperature:{C:1,F:1,K:1}
};
const labels={m:'Metres',km:'Kilometres',cm:'Centimetres',mm:'Millimetres',ft:'Feet',in:'Inches',mi:'Miles',kg:'Kilograms',g:'Grams',mg:'Milligrams',lb:'Pounds',oz:'Ounces',tonne:'Tonnes',L:'Litres',mL:'Millilitres',m3:'Cubic metres',gal:'US gallons',cup:'US cups',C:'Celsius',F:'Fahrenheit',K:'Kelvin'};
function populateUnits(){
 const cat=$('convert-category').value, keys=Object.keys(units[cat]);
 ['convert-from','convert-to'].forEach(id=>{const s=$(id);s.innerHTML='';keys.forEach(k=>{const o=document.createElement('option');o.value=k;o.textContent=labels[k];s.append(o);});});
 $( 'convert-from').value=keys[0]; $('convert-to').value=keys[1]||keys[0]; convert();
}
function convertTemp(v,from,to){let c=from==='C'?v:from==='F'?(v-32)*5/9:v-273.15;return to==='C'?c:to==='F'?c*9/5+32:c+273.15;}
function convert(){
 const cat=$('convert-category').value, from=$('convert-from').value,to=$('convert-to').value,v=safeNumber('convert-value');
 const result=cat==='temperature'?convertTemp(v,from,to):v*units[cat][from]/units[cat][to];
 $('convert-result').textContent=`${Number(result.toFixed(8)).toLocaleString('en-KE')} ${to}`;
}
$('convert-category').addEventListener('change',populateUnits);
['convert-value','convert-from','convert-to'].forEach(id=>$(id).addEventListener('input',convert));
$('swap-units').addEventListener('click',()=>{const a=$('convert-from').value;$('convert-from').value=$('convert-to').value;$('convert-to').value=a;convert();});
populateUnits();

function updatePercent(){
 const base=safeNumber('percent-base'), rate=safeNumber('percent-rate');
 $('percent-result').textContent=(base*rate/100).toLocaleString('en-KE',{maximumFractionDigits:4});
 const price=safeNumber('discount-price'), discount=safeNumber('discount-rate');
 $('discount-result').textContent=money(price*(1-discount/100));
}
['percent-base','percent-rate','discount-price','discount-rate'].forEach(id=>$(id).addEventListener('input',updatePercent)); updatePercent();

function dateFrom(id){const v=$(id).value;return v?new Date(`${v}T00:00:00`):null;}
function fmtDate(d){return new Intl.DateTimeFormat('en-KE',{day:'numeric',month:'short',year:'numeric'}).format(d);}
function updateDates(){
 const a=dateFrom('date-start'),b=dateFrom('date-end');
 $('date-diff').textContent=a&&b?`${Math.round(Math.abs(b-a)/86400000).toLocaleString()} days`:'Choose two dates';
 const base=dateFrom('date-base'),days=safeNumber('date-days');
 if(base){base.setDate(base.getDate()+days);$('date-added').textContent=fmtDate(base);}else $('date-added').textContent='—';
}
const today=new Date();const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
$('date-start').value=iso(today);$('date-end').value=iso(today);$('date-base').value=iso(today);
['date-start','date-end','date-base','date-days'].forEach(id=>$(id).addEventListener('input',updateDates));updateDates();

function renderExpenses(){
 const list=$('expense-list');list.innerHTML='';
 if(!expenses.length){list.innerHTML='<li class="empty">No expenses added yet.</li>';return;}
 expenses.forEach((x,i)=>{const li=document.createElement('li');const name=document.createElement('span');name.textContent=x.name;const amount=document.createElement('strong');amount.textContent=money(x.amount);const del=document.createElement('button');del.className='text-button';del.textContent='Remove';del.setAttribute('aria-label',`Remove ${x.name}`);del.addEventListener('click',()=>{expenses.splice(i,1);save('euh-expenses',expenses);renderExpenses();});li.append(name,amount,del);list.append(li);});
}
function updateBudget(){
 const income=safeNumber('budget-income'),other=safeNumber('budget-expenses'),added=expenses.reduce((s,x)=>s+x.amount,0);
 $('budget-balance').textContent=money(income-other-added);
}
['budget-income','budget-expenses'].forEach(id=>$(id).addEventListener('input',updateBudget));
$('add-expense').addEventListener('click',()=>{
 const name=$('expense-name').value.trim(),amount=safeNumber('expense-amount');
 if(!name||amount<=0)return toast('Enter an expense name and an amount above zero.');
 expenses.unshift({name,amount});save('euh-expenses',expenses);$('expense-name').value='';$('expense-amount').value='';renderExpenses();updateBudget();toast('Expense added.');
});
$('clear-expenses').addEventListener('click',()=>{if(!expenses.length)return; if(confirm('Clear all saved expense entries?')){expenses=[];save('euh-expenses',expenses);renderExpenses();updateBudget();}});
renderExpenses();updateBudget();

function updateText(){
 const value=$('text-input').value;
 $('word-count').textContent=value.trim()?value.trim().split(/\s+/).length:0;
 $('char-count').textContent=value.length;
 $('char-no-space').textContent=value.replace(/\s/g,'').length;
 $('line-count').textContent=value?value.split(/\r\n|\r|\n/).length:0;
}
$('text-input').addEventListener('input',updateText);
$('copy-text').addEventListener('click',()=>copyText($('text-input').value));
$('clear-text').addEventListener('click',()=>{$('text-input').value='';updateText();});
$('upper-text').addEventListener('click',()=>{$('text-input').value=$('text-input').value.toLocaleUpperCase();updateText();});
async function copyText(value){if(!value||value==='—')return toast('Nothing to copy.');try{await navigator.clipboard.writeText(value);toast('Copied to clipboard.');}catch{toast('Clipboard access is unavailable in this browser.');}}

function tick(){
 const now=new Date();
 $('side-clock').textContent=new Intl.DateTimeFormat('en-KE',{hour:'2-digit',minute:'2-digit',hour12:true}).format(now);
 $('side-date').textContent=new Intl.DateTimeFormat('en-KE',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now);
 $('live-clock').textContent=`Your local time: ${new Intl.DateTimeFormat('en-KE',{hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(now)}`;
}
tick();setInterval(tick,1000);$('year').textContent=new Date().getFullYear();

let installPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install-btn').hidden=false;});
$('install-btn').addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$('install-btn').hidden=true;});
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').then(()=>{$('offline-status').innerHTML='<i></i> Offline-ready';}).catch(()=>{$('offline-status').textContent='Online';});
renderHistory();
