const abc = { A: 72, B: 64, C: 58 };
const meanings = {
  Структура: 70,
  Честность: 62,
  Безопасность: 66,
  Осмысленность: 68,
  Действие: 74,
  Комфорт: 60,
};

const abcDescriptions = {
  A: 'Сильный драйв результата, скорость решений, высокий напор.',
  B: 'Баланс целей и людей, системное мышление, управляемый рост.',
  C: 'Стабильная командная среда, поддержка людей и предсказуемость.',
};

const controlsRoot = document.querySelector('#abc-controls');
const meaningRoot = document.querySelector('#meaning-controls');
const reportOutput = document.querySelector('#reportOutput');

function sliderTemplate(name, value, onInput) {
  const wrap = document.createElement('div');
  wrap.className = 'control';
  wrap.innerHTML = `
    <label><span>${name}</span><strong>${value}</strong></label>
    <input type="range" min="0" max="100" value="${value}" />
  `;
  const valueEl = wrap.querySelector('strong');
  wrap.querySelector('input').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    valueEl.textContent = v;
    onInput(v);
    refresh(false);
  });
  return wrap;
}

Object.entries(abc).forEach(([k, v]) => controlsRoot.appendChild(sliderTemplate(k, v, (nv) => (abc[k] = nv))));
Object.entries(meanings).forEach(([k, v]) => meaningRoot.appendChild(sliderTemplate(k, v, (nv) => (meanings[k] = nv))));

function pickArchetype() {
  const sorted = Object.entries(abc).sort((a, b) => b[1] - a[1]);
  const [lead, second] = sorted;
  return {
    lead: lead[0],
    title: `${lead[0]}-${second[0]} профиль`,
    text: `${abcDescriptions[lead[0]]} Вторичный контур: ${abcDescriptions[second[0]]}`,
  };
}

function calcScores() {
  const mean = Object.values(meanings).reduce((a, b) => a + b, 0) / 6;
  const burnout = Math.max(0, Math.round((abc.A * 0.6 + abc.B * 0.2) - (meanings.Комфорт * 0.55 + meanings.Безопасность * 0.45)));
  const toxicity = Math.max(0, Math.round((abc.A * 0.65) - (meanings.Честность * 0.55 + meanings.Осмысленность * 0.45)));
  const harmony = Math.round(mean * 0.55 + abc.B * 0.45);
  return {
    mean,
    burnout: Math.min(100, burnout),
    toxicity: Math.min(100, toxicity),
    harmony: Math.min(100, harmony),
  };
}

function severity(v) {
  if (v >= 60) return { label: 'Высокий', cls: 'risk-high' };
  if (v >= 35) return { label: 'Средний', cls: 'risk-mid' };
  return { label: 'Низкий', cls: 'risk-low' };
}

function buildRiskRegister(scores) {
  const risks = [];
  risks.push({
    name: 'Выгорание ключевых сотрудников',
    value: scores.burnout,
    reason: 'Высокое давление результата при дефиците комфорта/безопасности.',
    mitigation: 'Лимиты WIP, недельный контроль нагрузки, обязательные ретроспективы по инцидентам.',
  });
  risks.push({
    name: 'Токсичность управленческой коммуникации',
    value: scores.toxicity,
    reason: 'Доминирование стиля A при недостатке честности и осмысленности.',
    mitigation: 'Прозрачные решения, правило открытого признания ошибок, обратная связь 1:1.',
  });

  const actionGap = Math.max(0, meanings.Действие - meanings.Структура);
  risks.push({
    name: 'Срывы сроков из-за хаотичной реализации',
    value: actionGap,
    reason: 'Темп действий выше зрелости процессов и ролей.',
    mitigation: 'RACI по проектам, обязательный pre-mortem, контроль контрольных точек.',
  });

  return risks.sort((a, b) => b.value - a.value);
}

function buildRecommendations(archetype, scores, risks) {
  const plan = [];
  const topRisk = risks[0];

  if (archetype.lead === 'A') {
    plan.push('30 дней: внедрить еженедельный review рисков (безопасность, текучесть, климат), с персональным владельцем каждого риска.');
  } else if (archetype.lead === 'B') {
    plan.push('30 дней: сократить цикл решений через 2-недельные пилоты и stop/continue review.');
  } else {
    plan.push('30 дней: зафиксировать личные KPI руководителя по результату (сроки, маржинальность, качество), не только по климату.');
  }

  if (scores.toxicity >= 35) {
    plan.push('60 дней: внедрить стандарт управленческой коммуникации: "решение → аргументы → последствия → формат обратной связи".');
  } else {
    plan.push('60 дней: запустить peer-review между руководителями функций и аудит качества управленческих решений.');
  }

  plan.push(`90 дней: закрыть риск «${topRisk.name}» до уровня ≤ 30 через KPI-контур: метрика, владелец, дедлайн, ежемесячный отчет.`);
  return plan;
}

function buildKpiProjection(scores) {
  return {
    'Качество продукции': Math.round((meanings.Структура + meanings.Безопасность + abc.B) / 3),
    'Соблюдение сроков': Math.round((abc.A + meanings.Действие + meanings.Структура) / 3),
    'Вовлеченность команды': Math.round((meanings.Осмысленность + meanings.Комфорт + abc.C) / 3),
    'Текучесть (обратный показатель)': 100 - Math.round((meanings.Комфорт + meanings.Честность + abc.C) / 3),
    'HSE-инциденты (обратный показатель)': 100 - Math.round((meanings.Безопасность + meanings.Структура + abc.B) / 3),
    'Риск выгорания': scores.burnout,
  };
}

function renderRadar() {
  const svg = document.querySelector('#radar');
  const center = 180;
  const radius = 120;
  const labels = ['A', 'B', 'C'];

  const pts = labels.map((label, i) => {
    const angle = ((-90 + i * 120) * Math.PI) / 180;
    const val = abc[label] / 100;
    return {
      x: center + Math.cos(angle) * radius * val,
      y: center + Math.sin(angle) * radius * val,
      lx: center + Math.cos(angle) * (radius + 28),
      ly: center + Math.sin(angle) * (radius + 28),
      label,
    };
  });

  const rings = [0.25, 0.5, 0.75, 1].map((r) => {
    const ringPts = labels
      .map((_, i) => {
        const a = ((-90 + i * 120) * Math.PI) / 180;
        return `${center + Math.cos(a) * radius * r},${center + Math.sin(a) * radius * r}`;
      })
      .join(' ');
    return `<polygon points="${ringPts}" fill="none" stroke="rgba(255,255,255,0.18)"/>`;
  });

  svg.innerHTML = `${rings.join('')}<polygon points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" fill="rgba(87,199,255,0.35)" stroke="#57c7ff" stroke-width="2"/>${pts
    .map((p) => `<text x="${p.lx}" y="${p.ly}" fill="#dce6ff" text-anchor="middle" dominant-baseline="middle">${p.label}: ${abc[p.label]}</text>`)
    .join('')}`;
}

function renderHeatmap() {
  const root = document.querySelector('#heatmap');
  root.innerHTML = '';
  Object.entries(meanings).forEach(([name, val]) => {
    const row = document.createElement('div');
    row.className = 'heat-row';
    const label = document.createElement('span');
    label.textContent = `${name}: ${val}`;
    const cell = document.createElement('div');
    cell.className = 'heat-cell';
    const hue = Math.round((val / 100) * 120);
    cell.style.background = `linear-gradient(90deg, hsl(${hue} 75% 38%) ${val}%, rgba(255,255,255,0.08) ${val}%)`;
    row.append(label, cell);
    root.appendChild(row);
  });
}

function renderKPIChart(scores) {
  const canvas = document.querySelector('#kpiChart');
  const ctx = canvas.getContext('2d');
  const values = buildKpiProjection(scores);
  const entries = Object.entries(values);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = '14px Inter, sans-serif';
  const maxBarWidth = canvas.width - 270;

  entries.forEach(([name, val], i) => {
    const y = 22 + i * 38;
    const isInverse = name.includes('обратный');
    const effective = isInverse ? 100 - val : val;
    const color = effective > 70 ? '#3adb8f' : effective > 45 ? '#ffb545' : '#ff6174';

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText(name, 10, y + 14);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(230, y, maxBarWidth, 18);
    ctx.fillStyle = color;
    ctx.fillRect(230, y, (val / 100) * maxBarWidth, 18);
    ctx.fillStyle = '#e9efff';
    ctx.fillText(`${val}%`, 240 + (val / 100) * maxBarWidth, y + 14);
  });
}

function formatReport(data) {
  const risks = data.risks
    .map((r) => {
      const s = severity(r.value);
      return `<li><strong>${r.name}</strong><span class="risk-chip ${s.cls}">${s.label}: ${r.value}%</span><br><span class="muted">Причина:</span> ${r.reason}<br><span class="muted">Митигирующие меры:</span> ${r.mitigation}</li>`;
    })
    .join('');

  const recs = data.recommendations.map((x) => `<li>${x}</li>`).join('');
  const kpis = Object.entries(data.kpiProjection)
    .map(([k, v]) => `<li>${k}: <strong>${v}%</strong></li>`)
    .join('');

  return `
    <div class="report-grid">
      <div>
        <h3>1) Вывод по профилю</h3>
        <p><strong>${data.archetype.title}</strong> — ${data.archetype.text}</p>
        <p>Совместимость с миссией/видением: <strong>${data.scores.harmony}%</strong>.</p>
      </div>
      <div>
        <h3>2) Прогноз KPI на 1–2 квартала</h3>
        <ul>${kpis}</ul>
      </div>
    </div>
    <h3>3) Реестр рисков (приоритет сверху вниз)</h3>
    <ul>${risks}</ul>
    <h3>4) План действий 30/60/90</h3>
    <ul>${recs}</ul>
  `;
}

function buildReportText(data) {
  const risks = data.risks
    .map((r, i) => `${i + 1}. ${r.name} — ${severity(r.value).label} (${r.value}%).\n   Причина: ${r.reason}\n   Меры: ${r.mitigation}`)
    .join('\n');
  const recs = data.recommendations.map((x, i) => `${i + 1}. ${x}`).join('\n');
  const kpis = Object.entries(data.kpiProjection)
    .map(([k, v]) => `- ${k}: ${v}%`)
    .join('\n');

  return `ОТЧЕТ ПО ОЦЕНКЕ РУКОВОДИТЕЛЯ (ABC × СМЫСЛЫ)\n\nАрхетип: ${data.archetype.title}\nОписание: ${data.archetype.text}\nГармония профиля: ${data.scores.harmony}%\nРиск выгорания: ${data.scores.burnout}%\nРиск токсичности: ${data.scores.toxicity}%\n\nПРОГНОЗ KPI:\n${kpis}\n\nРЕЕСТР РИСКОВ:\n${risks}\n\nПЛАН 30/60/90:\n${recs}\n`;
}

function makeReport() {
  const archetype = pickArchetype();
  const scores = calcScores();
  const risks = buildRiskRegister(scores);
  const recommendations = buildRecommendations(archetype, scores, risks);
  const kpiProjection = buildKpiProjection(scores);
  return { archetype, scores, risks, recommendations, kpiProjection };
}

function refresh(renderReport = true) {
  const report = makeReport();

  document.querySelector('#archetype').textContent = report.archetype.title;
  document.querySelector('#archetype-text').textContent = report.archetype.text;
  document.querySelector('#harmony').textContent = `${report.scores.harmony}%`;
  document.querySelector('#burnout').textContent = `${report.scores.burnout}%`;
  document.querySelector('#toxicity').textContent = `${report.scores.toxicity}%`;

  renderRadar();
  renderHeatmap();
  renderKPIChart(report.scores);
  if (renderReport) reportOutput.innerHTML = formatReport(report);
  return report;
}

document.querySelector('#generateReport').addEventListener('click', () => refresh(true));
document.querySelector('#downloadReport').addEventListener('click', () => {
  const report = makeReport();
  const blob = new Blob([buildReportText(report)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'leader_report_abc_meanings.txt';
  link.click();
  URL.revokeObjectURL(url);
});

refresh(true);