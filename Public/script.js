const CHARACTERS = ["Amir","Beryl","Cassius","Haru","Hugo","Kayron","Khalipe","Lucas","Luke","Magna","Maribell","Mei Lin","Mika","Nia","Orlea","Owen","Rei","Renoa","Rin","Selena","Tressa","Veronica","Yuki"];

const CARD_VALUES = {
  neutral: 20,
  monster: 80,
  neutral_epiphany: 10,
  divine_epiphany: 20,
  forbidden: 20,
  converted: 10
};

const DUPE_BASE = [0,10,30,50,70];
const BASIC_REMOVE_BASE = [20,30,50,70];
const SPECIAL_REMOVE_BASE = [0,10,30,50,70];

function sumWithTail(baseList, n){
  if(!n || n<=0) return 0;
  const m = n;
  const baseLen = baseList.length;
  if(m <= baseLen) return baseList.slice(0,m).reduce((a,b)=>a+b,0);
  const baseSum = baseList.reduce((a,b)=>a+b,0);
  const last = baseList[baseLen-1];
  const extras = m - baseLen;
  const extrasSum = extras*last + 20*extras*(extras+1)/2;
  return baseSum + extrasSum;
}

function tierLimit(tier){
  tier = Number(tier)||1;
  if(tier<1) tier=1;
  if(tier>13) tier=13;
  return 30 + (tier - 1) * 10;
}

const panelsEl = document.getElementById('panels');
const tierEl = document.getElementById('tier');
const resetAllBtn = document.getElementById('resetAll');

for(let t=1;t<=13;t++){
  const opt = document.createElement('option'); opt.value = t; opt.textContent = `Tier ${t} — ${tierLimit(t)} pts`;
  tierEl.appendChild(opt);
}
tierEl.value = 1;

const panels = [];
for(let i=0;i<3;i++){
  const container = document.createElement('div'); container.className='panel';
  container.innerHTML = `
    <div style="display:flex;justify-content:flex-end;align-items:center;margin-bottom:8px">
      <select class="char" aria-label="Seleccionar personaje"></select>
    </div>
    <div class="fields"></div>
    <div class="result" aria-live="polite">
      <div class="total">Total: <span class="totalVal">0</span></div>
      <div class="limit">Límite: <span class="limitVal">${tierLimit(tierEl.value)}</span></div>
      <div class="status"><span class="statusTxt status-ok">✔ Dentro del límite</span></div>
    </div>
  `;
  panelsEl.appendChild(container);
  panels.push(container);
}

panels.forEach((panel, idx)=>{
  const sel = panel.querySelector('select.char');
  const placeholder = document.createElement('option');
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.textContent = 'Selecciona personaje';
  sel.appendChild(placeholder);
  CHARACTERS.forEach(c=>{ const o=document.createElement('option'); o.value=c; o.textContent=c; sel.appendChild(o); });

  const fields = [
    {key:'neutral', label:'Neutral (×20)'},
    {key:'monster', label:'Monster (×80)'},
    {key:'neutral_epiphany', label:'Neutral Epiphany (×10)'},
    {key:'divine_epiphany', label:'Divine Epiphany (×20)'},
    {key:'forbidden', label:'Forbidden (×20)'},
    {key:'converted', label:'Converted (×10)'}
  ];
  const extras = [
    {key:'dupes', label:'Card Dupes'},
    {key:'basic_removed', label:'Removals — Básicas'},
    {key:'special_removed', label:'Removals — Diferentes'}
  ];

  const fieldsEl = panel.querySelector('.fields');

  fields.forEach(f=>{
    const row = document.createElement('div'); row.className='row';
    const lbl = document.createElement('div'); lbl.className='label'; lbl.textContent = f.label;
    const ctrl = document.createElement('div'); ctrl.className='control';
    const minus = document.createElement('button'); minus.className='btn minus'; minus.textContent='−';
    const num = document.createElement('div'); num.className='num'; num.textContent='0'; num.dataset.key=f.key;
    const plus = document.createElement('button'); plus.className='btn plus'; plus.textContent='+';
    ctrl.appendChild(minus); ctrl.appendChild(num); ctrl.appendChild(plus);
    row.appendChild(lbl); row.appendChild(ctrl);
    fieldsEl.appendChild(row);

    minus.addEventListener('click',()=>{ changeNum(num, -1); computePanel(panel); });
    plus.addEventListener('click',()=>{ changeNum(num, +1); computePanel(panel); });
    num.addEventListener('dblclick', ()=>{ const v = prompt('Ingresa un número entero no negativo', num.textContent); if(v!==null){ const n=parseInt(v)||0; num.textContent = Math.max(0,n); computePanel(panel);} });
  });

  extras.forEach(f=>{
    const row = document.createElement('div'); row.className='row';
    const lbl = document.createElement('div'); lbl.className='label'; lbl.textContent = f.label;
    const ctrl = document.createElement('div'); ctrl.className='control';
    const minus = document.createElement('button'); minus.className='btn minus'; minus.textContent='−';
    const num = document.createElement('div'); num.className='num'; num.textContent='0'; num.dataset.key=f.key;
    const plus = document.createElement('button'); plus.className='btn plus'; plus.textContent='+';
    ctrl.appendChild(minus); ctrl.appendChild(num); ctrl.appendChild(plus);
    row.appendChild(lbl); row.appendChild(ctrl);
    fieldsEl.appendChild(row);

    minus.addEventListener('click',()=>{ changeNum(num, -1); computePanel(panel); });
    plus.addEventListener('click',()=>{ changeNum(num, +1); computePanel(panel); });
    num.addEventListener('dblclick', ()=>{ const v = prompt('Ingresa un número entero no negativo', num.textContent); if(v!==null){ const n=parseInt(v)||0; num.textContent = Math.max(0,n); computePanel(panel);} });
  });

  computePanel(panel);
});

function changeNum(numEl, delta){
  let v = parseInt(numEl.textContent)||0; v += delta; if(v<0) v=0; numEl.textContent = v;
}

function computePanel(panel){
  const tier = Number(tierEl.value)||1;
  const limit = tierLimit(tier);
  const totals = {cards_total:0, dupe_total:0, basic_remove_total:0, special_remove_total:0, total:0};

  const keys = ['neutral','monster','neutral_epiphany','divine_epiphany','forbidden','converted'];
  let cardsSum = 0;
  keys.forEach(k=>{
    const el = panel.querySelector(`.num[data-key='${k}']`);
    const val = el ? Number(el.textContent)||0 : 0;
    cardsSum += val * (CARD_VALUES[k] || 0);
  });
  totals.cards_total = cardsSum;

  const dupes = Number(panel.querySelector(`.num[data-key='dupes']`).textContent)||0;
  const basic_removed = Number(panel.querySelector(`.num[data-key='basic_removed']`).textContent)||0;
  const special_removed = Number(panel.querySelector(`.num[data-key='special_removed']`).textContent)||0;

  totals.dupe_total = sumWithTail(DUPE_BASE, dupes);
  totals.basic_remove_total = sumWithTail(BASIC_REMOVE_BASE, basic_removed);
  totals.special_remove_total = sumWithTail(SPECIAL_REMOVE_BASE, special_removed);

  totals.total = totals.cards_total + totals.dupe_total + totals.basic_remove_total + totals.special_remove_total;

  panel.querySelector('.totalVal').textContent = totals.total;
  panel.querySelector('.limitVal').textContent = limit;
  const statusEl = panel.querySelector('.statusTxt');
  if(totals.total <= limit){ statusEl.textContent = '✔ Dentro del límite'; statusEl.className='statusTxt status-ok'; }
  else { statusEl.textContent = '❌ Te pasaste del límite'; statusEl.className='statusTxt status-bad'; }

  return totals;
}

tierEl.addEventListener('change', ()=>{
  panels.forEach(p=>{
    p.querySelector('.limitVal').textContent = tierLimit(tierEl.value);
    computePanel(p);
  });
});

resetAllBtn.addEventListener('click', ()=>{
  panels.forEach((p,idx)=>{
    p.querySelectorAll('.num').forEach(n=>n.textContent='0');
    p.querySelector('select.char').selectedIndex = 0;
    computePanel(p);
  });
  tierEl.value = 1; tierEl.dispatchEvent(new Event('change'));
});

panels.forEach(p=>computePanel(p));
