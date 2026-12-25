
const $ = id => document.getElementById(id);

const money = n => new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES'
}).format(Number.isFinite(n) ? n : 0);

const safeNumber = id => {
  const n = Number($(id).value);
  return Number.isFinite(n) ? n : 0;
};

let calcHistory = [];
let expenses = [];

try {
  calcHistory = JSON.parse(localStorage.getItem('euh-calc-history') || '[]');
  expenses = JSON.parse(localStorage.getItem('euh-expenses') || '[]');
  if (!Array.isArray(calcHistory)) calcHistory = [];
  if (!Array.isArray(expenses)) expenses = [];
} catch {
  calcHistory = [];
  expenses = [];
}

let lastAnswer = calcHistory.length ? Number(calcHistory[0].result) : 0;
let toastTimer;

function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    toast('Could not save on this device.');
  }
}

// TOOL NAVIGATION
function showTool(name) {
  document.querySelectorAll('.nav-item').forEach(b =>
    b.classList.toggle('active', b.dataset.tool === name)
  );

  document.querySelectorAll('.tool-view').forEach(v =>
    v.classList.toggle('active', v.id === `view-${name}`)
  );

  const info = {
    calculator: ['SCIENTIFIC MATH', 'Calculator', '＋'],
    converter: ['EVERYDAY CONVERSIONS', 'Unit converter', '↔'],
    percentage: ['QUICK MATH', 'Percentage tools', '%'],
    date: ['TIME & DATE', 'Date and time', '◷'],
    budget: ['PERSONAL FINANCE', 'Money tools', 'KSh'],
    text: ['WRITING TOOLS', 'Text tools', 'Aa']
  }[name];

  $('tool-kicker').textContent = info[0];
  $('tool-title').textContent = info[1];
  $('tool-icon').textContent = info[2];
}

document.querySelectorAll('.nav-item').forEach(b =>
  b.addEventListener('click', () => showTool(b.dataset.tool))
);

// SCIENTIFIC CALCULATOR
function tokenize(expression) {
  const tokens = [];
  let i = 0;

  while (i < expression.length) {
    const rest = expression.slice(i);

    if (/^\s+/.test(rest)) {
      i += rest.match(/^\s+/)[0].length;
      continue;
    }

    const number = rest.match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);
    if (number) {
      tokens.push({ type: 'number', value: Number(number[0]) });
      i += number[0].length;
      continue;
    }

    const word = rest.match(/^[a-z]+/i);
    if (word) {
      tokens.push({ type: 'word', value: word[0].toLowerCase() });
      i += word[0].length;
      continue;
    }

    if ('+-*/^()%!'.includes(expression[i])) {
      tokens.push({ type: 'symbol', value: expression[i] });
      i++;
      continue;
    }

    throw new Error('Invalid character');
  }

  return tokens;
}

function evaluateScientific(expression) {
  const tokens = tokenize(expression);
  let position = 0;

  const peek = () => tokens[position];
  const take = () => tokens[position++];

  const angle = $('angle-mode').value;
  const toRadians = x => angle === 'DEG' ? x * Math.PI / 180 : x;

  function factorial(n) {
    if (!Number.isInteger(n) || n < 0 || n > 170) {
      throw new Error('Factorial requires an integer from 0 to 170');
    }

    let result = 1;
    for (let i = 2; i <= n; i++) result *= i;
    return result;
  }

  function callFunction(name, x) {
    const functions = {
      sin: () => Math.sin(toRadians(x)),
      cos: () => Math.cos(toRadians(x)),
      tan: () => Math.tan(toRadians(x)),
      log: () => Math.log10(x),
      ln: () => Math.log(x),
      sqrt: () => Math.sqrt(x),
      abs: () => Math.abs(x),
      exp: () => Math.exp(x)
    };

    if (!functions[name]) throw new Error('Unknown function');

    const result = functions[name]();
    if (!Number.isFinite(result)) throw new Error('Invalid result');
    return result;
  }

  function primary() {
    const token = take();
    if (!token) throw new Error('Incomplete expression');

    let value;

    if (token.type === 'number') {
      value = token.value;
    } else if (token.value === '(') {
      value = addition();
      if (!peek() || take().value !== ')') {
        throw new Error('Missing closing bracket');
      }
    } else if (token.type === 'word') {
      if (token.value === 'pi') {
        value = Math.PI;
      } else if (token.value === 'e') {
        value = Math.E;
      } else if (token.value === 'ans') {
        value = lastAnswer;
      } else {
        if (!peek() || peek().value !== '(') {
          throw new Error('Function needs brackets');
        }
        take();
        const argument = addition();
        if (!peek() || take().value !== ')') {
          throw new Error('Missing function bracket');
        }
        value = callFunction(token.value, argument);
      }
    } else {
      throw new Error('Invalid expression');
    }

    while (peek() && (peek().value === '!' || peek().value === '%')) {
      const operation = take().value;
      value = operation === '!' ? factorial(value) : value / 100;
    }

    return value;
  }

  function power() {
    const base = primary();
    if (peek() && peek().value === '^') {
      take();
      return Math.pow(base, unary());
    }
    return base;
  }

  function unary() {
    if (peek() && peek().value === '+') {
      take();
      return unary();
    }
    if (peek() && peek().value === '-') {
      take();
      return -unary();
    }
    return power();
  }

  function multiplication() {
    let value = unary();

    while (peek() && ['*', '/'].includes(peek().value)) {
      const operation = take().value;
      const next = unary();
      value = operation === '*' ? value * next : value / next;
    }

    return value;
  }

  function addition() {
    let value = multiplication();

    while (peek() && ['+', '-'].includes(peek().value)) {
      const operation = take().value;
      const next = multiplication();
      value = operation === '+' ? value + next : value - next;
    }

    return value;
  }

  if (!tokens.length) throw new Error('Empty expression');

  const result = addition();

  if (position !== tokens.length || !Number.isFinite(result)) {
    throw new Error('Invalid calculation');
  }

  return Number(result.toPrecision(12));
}

function calculate() {
  const expr = $('calc-display').value.trim();

  if (!expr) return toast('Enter a calculation first.');

  try {
    const result = evaluateScientific(expr);
    lastAnswer = result;

    $('calc-result').textContent = result.toLocaleString('en-KE', {
      maximumFractionDigits: 10
    });

    calcHistory.unshift({ expr, result });
    calcHistory = calcHistory.slice(0, 10);

    save('euh-calc-history', calcHistory);
    renderHistory();
  } catch (error) {
    toast(error.message || 'That calculation is not valid.');
  }
}

$('calculate-btn').addEventListener('click', calculate);

$('calc-display').addEventListener('keydown', e => {
  if (e.key === 'Enter') calculate();
});

document.querySelectorAll('[data-key]').forEach(button => {
  button.addEventListener('click', () => {
    const key = button.dataset.key;
    const input = $('calc-display');

    if (key === 'clear') {
      input.value = '';
    } else if (key === 'back') {
      input.value = input.value.slice(0, -1);
    } else {
      input.value += key;
    }

    input.focus();
  });
});

$('angle-mode').addEventListener('change', () => {
  toast(`Angle mode: ${$('angle-mode').value}`);
});

function renderHistory() {
  const list = $('calc-history');
  list.innerHTML = '';

  if (!calcHistory.length) {
    list.innerHTML = '<li class="empty">Your recent calculations will appear here.</li>';
    return;
  }

  calcHistory.forEach(item => {
    const li = document.createElement('li');
    const expression = document.createElement('span');
    const result = document.createElement('strong');

    expression.textContent = item.expr;
    result.textContent = Number(item.result).toLocaleString('en-KE');

    li.append(expression, result);
    list.append(li);
  });
}

$('clear-history').addEventListener('click', () => {
  calcHistory = [];
  save('euh-calc-history', calcHistory);
  renderHistory();
});

$('copy-result').addEventListener('click', () =>
  copyText($('calc-result').textContent)
);

// UNIT CONVERTER
const units = {
  length: { m: 1, km: 1000, cm: .01, mm: .001, ft: .3048, in: .0254, mi: 1609.344 },
  weight: { kg: 1, g: .001, mg: .000001, lb: .45359237, oz: .028349523125, tonne: 1000 },
  volume: { L: 1, mL: .001, m3: 1000, gal: 3.785411784, cup: .2365882365 },
  temperature: { C: 1, F: 1, K: 1 }
};

const labels = {
  m: 'Metres', km: 'Kilometres', cm: 'Centimetres', mm: 'Millimetres',
  ft: 'Feet', in: 'Inches', mi: 'Miles',
  kg: 'Kilograms', g: 'Grams', mg: 'Milligrams',
  lb: 'Pounds', oz: 'Ounces', tonne: 'Tonnes',
  L: 'Litres', mL: 'Millilitres', m3: 'Cubic metres',
  gal: 'US gallons', cup: 'US cups',
  C: 'Celsius', F: 'Fahrenheit', K: 'Kelvin'
};

function populateUnits() {
  const category = $('convert-category').value;
  const keys = Object.keys(units[category]);

  ['convert-from', 'convert-to'].forEach(id => {
    const select = $(id);
    select.innerHTML = '';

    keys.forEach(key => {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = labels[key];
      select.append(option);
    });
  });

  $('convert-from').value = keys[0];
  $('convert-to').value = keys[1] || keys[0];
  convert();
}

function convertTemp(v, from, to) {
  const c = from === 'C' ? v : from === 'F' ? (v - 32) * 5 / 9 : v - 273.15;
  return to === 'C' ? c : to === 'F' ? c * 9 / 5 + 32 : c + 273.15;
}

function convert() {
  const category = $('convert-category').value;
  const from = $('convert-from').value;
  const to = $('convert-to').value;
  const value = safeNumber('convert-value');

  const result = category === 'temperature'
    ? convertTemp(value, from, to)
    : value * units[category][from] / units[category][to];

  $('convert-result').textContent =
    `${Number(result.toFixed(8)).toLocaleString('en-KE')} ${to}`;
}

$('convert-category').addEventListener('change', populateUnits);

['convert-value', 'convert-from', 'convert-to'].forEach(id =>
  $(id).addEventListener('input', convert)
);

$('swap-units').addEventListener('click', () => {
  const a = $('convert-from').value;
  $('convert-from').value = $('convert-to').value;
  $('convert-to').value = a;
  convert();
});

populateUnits();

// PERCENTAGE AND DISCOUNT
function updatePercent() {
  const base = safeNumber('percent-base');
  const rate = safeNumber('percent-rate');

  $('percent-result').textContent =
    (base * rate / 100).toLocaleString('en-KE', { maximumFractionDigits: 4 });

  const price = safeNumber('discount-price');
  const discount = safeNumber('discount-rate');

  $('discount-result').textContent = money(price * (1 - discount / 100));
}

['percent-base', 'percent-rate', 'discount-price', 'discount-rate'].forEach(id =>
  $(id).addEventListener('input', updatePercent)
);

updatePercent();

// DATE CALCULATOR
function dateFrom(id) {
  const value = $(id).value;
  return value ? new Date(`${value}T00:00:00`) : null;
}

function fmtDate(date) {
  return new Intl.DateTimeFormat('en-KE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

function updateDates() {
  const a = dateFrom('date-start');
  const b = dateFrom('date-end');

  $('date-diff').textContent = a && b
    ? `${Math.round(Math.abs(b - a) / 86400000).toLocaleString()} days`
    : 'Choose two dates';

  const base = dateFrom('date-base');
  const days = safeNumber('date-days');

  if (base) {
    base.setDate(base.getDate() + days);
    $('date-added').textContent = fmtDate(base);
  } else {
    $('date-added').textContent = '—';
  }
}

const today = new Date();
const iso = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

$('date-start').value = iso(today);
$('date-end').value = iso(today);
$('date-base').value = iso(today);

['date-start', 'date-end', 'date-base', 'date-days'].forEach(id =>
  $(id).addEventListener('input', updateDates)
);

updateDates();

// EXPENSES AND BUDGET
function renderExpenses() {
  const list = $('expense-list');
  list.innerHTML = '';

  if (!expenses.length) {
    list.innerHTML = '<li class="empty">No expenses added yet.</li>';
    return;
  }

  expenses.forEach((item, index) => {
    const li = document.createElement('li');
    const name = document.createElement('span');
    const amount = document.createElement('strong');
    const del = document.createElement('button');

    name.textContent = item.name;
    amount.textContent = money(item.amount);
    del.className = 'text-button';
    del.textContent = 'Remove';

    del.addEventListener('click', () => {
      expenses.splice(index, 1);
      save('euh-expenses', expenses);
      renderExpenses();
      updateBudget();
    });

    li.append(name, amount, del);
    list.append(li);
  });
}

function updateBudget() {
  const income = safeNumber('budget-income');
  const other = safeNumber('budget-expenses');
  const added = expenses.reduce((sum, item) => sum + item.amount, 0);

  $('budget-balance').textContent = money(income - other - added);
}

['budget-income', 'budget-expenses'].forEach(id =>
  $(id).addEventListener('input', updateBudget)
);

$('add-expense').addEventListener('click', () => {
  const name = $('expense-name').value.trim();
  const amount = safeNumber('expense-amount');

  if (!name || amount <= 0) {
    return toast('Enter an expense name and an amount above zero.');
  }

  expenses.unshift({ name, amount });
  save('euh-expenses', expenses);

  $('expense-name').value = '';
  $('expense-amount').value = '';

  renderExpenses();
  updateBudget();
  toast('Expense added.');
});

$('clear-expenses').addEventListener('click', () => {
  if (!expenses.length) return;

  if (confirm('Clear all saved expense entries?')) {
    expenses = [];
    save('euh-expenses', expenses);
    renderExpenses();
    updateBudget();
  }
});

renderExpenses();
updateBudget();

// TEXT TOOLS
function updateText() {
  const value = $('text-input').value;

  $('word-count').textContent = value.trim()
    ? value.trim().split(/\s+/).length : 0;

  $('char-count').textContent = value.length;
  $('char-no-space').textContent = value.replace(/\s/g, '').length;
  $('line-count').textContent = value
    ? value.split(/\r\n|\r|\n/).length : 0;
}

$('text-input').addEventListener('input', updateText);

$('copy-text').addEventListener('click', () =>
  copyText($('text-input').value)
);

$('clear-text').addEventListener('click', () => {
  $('text-input').value = '';
  updateText();
});

$('upper-text').addEventListener('click', () => {
  $('text-input').value = $('text-input').value.toLocaleUpperCase();
  updateText();
});

async function copyText(value) {
  if (!value || value === '—') return toast('Nothing to copy.');

  try {
    await navigator.clipboard.writeText(value);
    toast('Copied to clipboard.');
  } catch {
    toast('Clipboard access is unavailable in this browser.');
  }
}

// FULL SCREEN
const fullscreenButton = $('fullscreen-btn');

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  } catch {
    toast('Full screen is not supported in this browser.');
  }
}

fullscreenButton.addEventListener('click', toggleFullscreen);

document.addEventListener('fullscreenchange', () => {
  fullscreenButton.textContent = document.fullscreenElement
    ? 'Exit full screen'
    : 'Full screen';
});

// CLOCK
function tick() {
  const now = new Date();

  $('side-clock').textContent =
    new Intl.DateTimeFormat('en-KE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(now);

  $('side-date').textContent =
    new Intl.DateTimeFormat('en-KE', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(now);

  $('live-clock').textContent =
    `Your local time: ${new Intl.DateTimeFormat('en-KE', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(now)}`;
}

tick();
setInterval(tick, 1000);
$('year').textContent = new Date().getFullYear();

// INSTALL APP
let installPrompt;

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  $('install-btn').hidden = false;
});

$('install-btn').addEventListener('click', async () => {
  if (!installPrompt) return;

  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $('install-btn').hidden = true;
});

// OFFLINE SUPPORT
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js')
    .then(() => {
      $('offline-status').innerHTML = '<i></i> Offline-ready';
    })
    .catch(() => {
      $('offline-status').textContent = 'Online';
    });
}

renderHistory();
