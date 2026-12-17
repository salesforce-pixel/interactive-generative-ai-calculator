'use strict';

/* ════════════════════════════════════════════════════════
   RATE CARDS
   Flex Credits: checked against the official Flex Credits Rate Card
   (Agentforce + Service tables) on Dec 17, 2026.
   Einstein Requests: Einstein Requests Rate Card effective Oct 24, 2025.
   ════════════════════════════════════════════════════════ */

const RATE_CARD_CHECKED = 'Dec 17, 2026';

const TIERS = {
  Basic:    { name: 'Basic',    tag: 'Foundational', desc: 'Fast, lightweight models',  fc: 2,  er: 4  },
  Standard: { name: 'Standard', tag: 'Foundational', desc: 'Balanced, general purpose', fc: 4,  er: 10 },
  Advanced: { name: 'Advanced', tag: 'Foundational', desc: 'Frontier reasoning models', fc: 16, er: 38 },
  Starter:  { name: 'Starter',  tag: 'BYOLLM',       desc: 'Your own hosted model',     fc: 2,  er: 4  },
};

const ACTIONS = {
  Standard:      { name: 'Standard Action',       family: 'Agentforce Actions',       desc: 'Out-of-the-box actions',            production: 20,  sandbox: 16, unit: 'call',       units: 'calls' },
  Custom:        { name: 'Custom Action',         family: 'Agentforce Actions',       desc: 'Actions you build: Flow, Apex, prompts', production: 20,  sandbox: 16, unit: 'call',       units: 'calls' },
  StandardVoice: { name: 'Standard Voice Action', family: 'Agentforce Voice Actions', desc: 'Standard actions in voice',         production: 30,  sandbox: 24, unit: 'call',       units: 'calls' },
  CustomVoice:   { name: 'Custom Voice Action',   family: 'Agentforce Voice Actions', desc: 'Custom actions in voice',           production: 30,  sandbox: 24, unit: 'call',       units: 'calls' },
  HelpAgent:     { name: 'Help Agent Resolution', family: 'Service',                  desc: 'Billed per resolution',            production: 400, sandbox: 0,  unit: 'resolution', units: 'resolutions' },
};

/* Source: Large Language Model Support (Salesforce Help), Salesforce-managed
   models table, read Dec 17, 2026. Deprecated/rerouted models are excluded and
   listed in REROUTED instead; (Beta) labels are kept as the article has them. */
const MODELS_CHECKED = 'Dec 17, 2026';
const MODELS = {
  Basic: [
    'Salesforce Koa Express', 'Nova Lite', 'Claude Haiku 5.5', 'Nemotron 3 Nano 30B',
    'Ministral 14B 3.0', 'GPT-4o-mini (GPT 4 Omni Mini)', 'GPT-4.1 Mini', 'GPT 5.4 Mini',
    'GPT 5.6 Luna', 'GPT 6 Luna', 'Gemini 3 Flash (Beta)', 'Gemini 3.1 Flash Lite',
    'Gemini 3.5 Flash', 'Gemini 3.5 Flash Lite', 'Gemini 3.6 Flash', 'Gemini 3.7 Flash',
    'Gemini 3.8 Flash', 'Gemini 4 Hydrogen',
  ],
  Standard: [
    'Nova Pro', 'Nova 2 Lite', 'Claude Haiku 4.5', 'Claude Sonnet 4.5', 'Claude Sonnet 4.6',
    'Claude Sonnet 5', 'Claude Sonnet 5.5', 'Nemotron 3 Super 120B', 'GPT-4o (GPT 4 Omni)',
    'GPT-4.1', 'GPT 5.1', 'GPT 5.2', 'GPT 5.4', 'GPT 5.6 Terra', 'GPT 6.1 Terra',
    'Gemini 3.1 Pro (Beta)', 'Gemini 4 Argon',
  ],
  Advanced: [
    'Claude Opus 4.5', 'Claude Opus 4.6', 'Claude Opus 4.7', 'Claude Opus 4.8',
    'Claude Opus 5', 'Claude Opus 5.5', 'GPT 5.5', 'GPT 5.6 Sol', 'GPT 6 Sol',
    'GPT 6 Astra', 'GPT 6.1 Sol', 'Gemini 4 Carbon',
  ],
  Starter: null, // BYOLLM: any model the customer hosts
};

/* Recently deprecated models and where they now reroute (same article).
   Only reroutes from Oct 2026 onward that previously sat in a tier above. */
const REROUTED = [
  { from: 'GPT-5',                 fromTier: 'Standard', to: 'GPT 5.6 Sol',            toTier: 'Advanced', date: 'Dec 11, 2026' },
  { from: 'O3',                    fromTier: 'Standard', to: 'GPT 5.6 Sol',            toTier: 'Advanced', date: 'Nov 19, 2026' },
  { from: 'GPT-5 Mini',            fromTier: 'Basic',    to: 'Salesforce Koa Express', toTier: 'Basic',    date: 'Dec 11, 2026' },
  { from: 'O4 Mini',               fromTier: 'Standard', to: 'GPT 5.6 Terra',          toTier: 'Standard', date: 'Oct 26, 2026' },
  { from: 'Gemini 2.5 Pro',        fromTier: 'Standard', to: 'Gemini 3.5 Flash',       toTier: 'Basic',    date: 'Oct 20, 2026' },
  { from: 'Gemini 2.5 Flash',      fromTier: 'Basic',    to: 'Gemini 3.5 Flash',       toTier: 'Basic',    date: 'Oct 20, 2026' },
  { from: 'Gemini 2.5 Flash-Lite', fromTier: 'Basic',    to: 'Gemini 3.5 Flash-Lite',  toTier: 'Basic',    date: 'Oct 20, 2026' },
];

const WORDS_PER_TOKEN  = 0.75;
const TOKENS_PER_CHUNK = 2000;

const UNITS = {
  flex:     { long: 'Flex Credits',      short: 'FC', rateKey: 'fc' },
  einstein: { long: 'Einstein Requests', short: 'ER', rateKey: 'er' },
};

const QUICK = {
  words:  [500, 1500, 3000, 7500],
  tokens: [1000, 2000, 4000, 10000],
  count:  [100, 1000, 10000, 100000],
};

/* ════════════════════════════════════════════════════════
   STATE
   ════════════════════════════════════════════════════════ */

const state = {
  system: 'flex',       // 'flex' | 'einstein'
  kind:   'prompts',    // 'prompts' | 'actions' (Einstein Requests always uses prompts)
  tier:   'Standard',
  mode:   'words',      // 'words' | 'tokens'
  volume: null,
  action: 'Standard',
  env:    'production',
  count:  null,
};

const effectiveKind = () => (state.system === 'einstein' ? 'prompts' : state.kind);

/* ════════════════════════════════════════════════════════
   CALCULATIONS: pure, no DOM
   ════════════════════════════════════════════════════════ */

function toTokens(value, mode) {
  return mode === 'words' ? Math.ceil(value / WORDS_PER_TOKEN) : value;
}

function calcPrompt(system, tier, value, mode) {
  const tokens = toTokens(value, mode);
  const words  = mode === 'words' ? value : Math.round(tokens * WORDS_PER_TOKEN);
  const chunks = Math.ceil(tokens / TOKENS_PER_CHUNK);
  const rate   = TIERS[tier][UNITS[system].rateKey];
  return { total: chunks * rate, tokens, words, chunks, rate };
}

function calcAction(action, env, count) {
  const rate = ACTIONS[action][env];
  return { total: count * rate, rate, count };
}

function calcRange(total) {
  return { low: Math.round(total * 0.8), mid: total, high: Math.round(total * 1.5) };
}

/* ════════════════════════════════════════════════════════
   ESTIMATE MODEL: everything the results panel needs
   ════════════════════════════════════════════════════════ */

const fmt = n => n.toLocaleString('en-US');

function buildEstimate() {
  const unit = UNITS[state.system];
  const kind = effectiveKind();

  if (kind === 'prompts') {
    if (!state.volume) return { ready: false, unit };
    const r    = calcPrompt(state.system, state.tier, state.volume, state.mode);
    const tier = TIERS[state.tier];
    const chunkWord = r.chunks === 1 ? 'chunk' : 'chunks';
    const formula = (state.mode === 'words'
      ? `${fmt(r.words)} words → ${fmt(r.tokens)} tokens → `
      : `${fmt(r.tokens)} tokens → `) +
      `${fmt(r.chunks)} ${chunkWord} × ${r.rate} ${unit.short} = ${fmt(r.total)} ${unit.short}`;

    const breakdown = state.mode === 'words'
      ? [['Input', `${fmt(r.words)} words`], ['Estimated tokens', `${fmt(r.tokens)}`, '÷ 0.75 words per token']]
      : [['Input', `${fmt(r.tokens)} tokens`], ['≈ Words', `${fmt(r.words)}`]];
    breakdown.push(
      ['2K-token chunks', fmt(r.chunks), `⌈${fmt(r.tokens)} ÷ 2,000⌉, rounded up`],
      [`${tier.name} rate`, `${r.rate} ${unit.short} / chunk`],
      ['Total', `${fmt(r.total)} ${unit.long}`],
    );

    return {
      ready: true, unit, total: r.total, formula, breakdown,
      warnings: promptWarnings(r, unit),
      steps: promptSteps(r, unit),
      subject: `${tier.name} prompts`,
    };
  }

  if (!state.count) return { ready: false, unit };
  const a = ACTIONS[state.action];
  const r = calcAction(state.action, state.env, state.count);
  const envName = state.env === 'production' ? 'Production' : 'Sandbox';
  const formula = `${fmt(r.count)} ${r.count === 1 ? a.unit : a.units} × ${r.rate} FC = ${fmt(r.total)} FC`;
  return {
    ready: true, unit, total: r.total, formula,
    breakdown: [
      ['Usage type', a.name],
      ['Environment', envName],
      [`${a.units[0].toUpperCase()}${a.units.slice(1)}`, fmt(r.count)],
      ['Rate', `${r.rate} FC / ${a.unit}`],
      ['Total', `${fmt(r.total)} Flex Credits`],
    ],
    warnings: actionWarnings(r, a),
    steps: actionSteps(r, a),
    subject: `${a.name}s (${envName.toLowerCase()})`,
  };
}

function promptWarnings(r, unit) {
  const w = [];
  if (state.mode === 'words') {
    w.push({ type: 'info', title: 'Words are approximate',
      msg: 'Converted at 1 token ≈ 0.75 words. For proposals, use real token counts from API logs or a tokenizer.' });
  } else if (state.volume >= 1000 && state.volume % 500 === 0) {
    w.push({ type: 'warn', title: 'Round number',
      msg: `${fmt(state.volume)} tokens looks like a guess. Measure real usage from test conversations before you commit.` });
  }
  if (state.tier === 'Advanced') {
    const std = TIERS.Standard[unit.rateKey];
    const mult = +(r.rate / std).toFixed(1);
    w.push({ type: 'alert', title: 'Premium tier',
      msg: `Advanced prompts cost ${r.rate} ${unit.short}, ${mult}× the Standard rate. Confirm the workload needs an Advanced model (Claude Opus, GPT 5.5 / 5.6 Sol, GPT 6.x Sol / Astra, Gemini 4 Carbon).` });
  }
  if (state.tier === 'Starter') {
    w.push({ type: 'info', title: 'BYOLLM selected',
      msg: 'Confirm the customer has its own LLM integration and infrastructure before sizing with this tier.' });
  }
  if (r.total > 10000) {
    w.push({ type: 'warn', title: 'Large estimate',
      msg: `${fmt(r.total)} ${unit.long} is substantial. Validate it with pilot data before finalising a contract.` });
  }
  return w;
}

function actionWarnings(r, a) {
  const w = [];
  const sandbox = a.sandbox;
  if (state.env === 'production' && r.count < 100 && sandbox < a.production) {
    w.push({ type: 'info', title: 'Testing? Use sandbox',
      msg: `A ${a.name.toLowerCase()} costs ${sandbox} FC in sandbox vs ${a.production} FC in production. Run PoCs and testing in sandbox.` });
  }
  if (r.count > 10000) {
    w.push({ type: 'warn', title: 'High volume',
      msg: `${fmt(r.count)} ${a.units} is significant. Check error handling, retry logic and seasonal peaks with the customer.` });
  }
  return w;
}

function commonSteps(total, unit) {
  return [
    { p: 'high', title: 'Budget for the high-usage scenario',
      desc: `Plan for ${fmt(Math.round(total * 1.5))} ${unit.long} (+50%) to cover variance, retries and growth.` },
    { p: 'high', title: 'Monitor usage from day one',
      desc: 'Use Digital Wallet to track daily and weekly consumption for the first 30–60 days after launch.' },
  ];
}

function closingSteps() {
  return [
    { p: 'medium', title: 'Review quarterly', desc: 'Compare actual with estimated consumption and adjust the forecast.' },
    { p: 'low', title: 'Document your assumptions', desc: 'Record conversation length, daily active users and response complexity.' },
  ];
}

function promptSteps(r, unit) {
  const steps = [];
  const guessed = state.mode === 'words' || state.volume % 1000 === 0;
  steps.push(guessed
    ? { p: 'high', title: 'Run test conversations', desc: 'Run 50–100 realistic conversations to measure actual token usage.' }
    : { p: 'medium', title: 'Validate token measurements', desc: 'Make sure token counts come from API logs or a tokenizer, not estimates.' });
  steps.push(...commonSteps(r.total, unit));
  if (state.tier === 'Standard' || state.tier === 'Advanced') {
    steps.push({ p: 'medium', title: 'Confirm the LLM tier',
      desc: `Check that ${state.tier} models are needed. A lower tier may meet the use case for less.` });
  }
  return steps.concat(closingSteps());
}

function actionSteps(r, a) {
  const steps = [{ p: 'high', title: `Count ${a.units} per conversation`,
    desc: `Use test runs to see how many ${a.units} a typical conversation produces, then multiply by expected volume.` }];
  steps.push(...commonSteps(r.total, UNITS.flex));
  return steps.concat(closingSteps());
}

/* ════════════════════════════════════════════════════════
   DOM HELPERS
   ════════════════════════════════════════════════════════ */

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const parseNum = v => {
  const n = parseInt(String(v).replace(/[^\d]/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const setRadio = (name, value) => {
  const input = document.querySelector(`input[name="${name}"][value="${value}"]`);
  if (input) input.checked = true;
};

/* ════════════════════════════════════════════════════════
   STATIC BUILDS (run once)
   ════════════════════════════════════════════════════════ */

function buildTierTiles() {
  $('tier-tiles').innerHTML = Object.entries(TIERS).map(([key, t]) => `
    <label class="tile">
      <input type="radio" name="tier" value="${key}"${key === state.tier ? ' checked' : ''}>
      <span class="tile-body">
        <span class="tile-top"><span class="tile-title">${esc(t.name)}</span>${t.tag === 'BYOLLM' ? '<span class="tag tag-muted">BYOLLM</span>' : ''}</span>
        <span class="tile-desc">${esc(t.desc)}</span>
        <span class="tile-rate"><strong id="tier-rate-${key}"></strong> / 2K tokens</span>
      </span>
    </label>`).join('');
}

function buildActionTiles() {
  $('action-tiles').innerHTML = Object.entries(ACTIONS).map(([key, a]) => `
    <label class="tile">
      <input type="radio" name="action" value="${key}"${key === state.action ? ' checked' : ''}>
      <span class="tile-body">
        <span class="tile-top"><span class="tile-title">${esc(a.name)}</span></span>
        <span class="tile-desc">${esc(a.desc)}</span>
        <span class="tile-rate"><strong>${a.production} FC</strong> prod · ${a.sandbox} FC sandbox</span>
      </span>
    </label>`).join('');
}

function buildRateCards() {
  const group = label => `<tr class="rc-group"><td colspan="4">${esc(label)}</td></tr>`;
  const row = (key, label, prod, sand, per) => `
    <tr data-rc="${key}">
      <th scope="row">${esc(label)}</th>
      <td class="num">${prod}</td><td class="num">${sand}</td><td class="per">${per}</td>
    </tr>`;

  const flexRows = [
    group('Agentforce Actions'),
    row('a:Standard', 'Standard Action', 20, 16, 'per call'),
    row('a:Custom', 'Custom Action', 20, 16, 'per call'),
    group('Agentforce Voice Actions'),
    row('a:StandardVoice', 'Standard Voice Action', 30, 24, 'per call'),
    row('a:CustomVoice', 'Custom Voice Action', 30, 24, 'per call'),
    group('Bring Your Own Large Language Models'),
    row('p:Starter', 'Starter Prompts', TIERS.Starter.fc, TIERS.Starter.fc, 'per 2K tokens'),
    group('Salesforce-enabled foundational LLMs'),
    row('p:Basic', 'Basic Prompts', TIERS.Basic.fc, TIERS.Basic.fc, 'per 2K tokens'),
    row('p:Standard', 'Standard Prompts', TIERS.Standard.fc, TIERS.Standard.fc, 'per 2K tokens'),
    row('p:Advanced', 'Advanced Prompts', TIERS.Advanced.fc, TIERS.Advanced.fc, 'per 2K tokens'),
    group('Service'),
    row('a:HelpAgent', 'Help Agent Resolutions', ACTIONS.HelpAgent.production, ACTIONS.HelpAgent.sandbox, 'per resolution'),
  ].join('');

  $('rc-flex').innerHTML = `
    <table class="rc-table">
      <thead><tr><th scope="col">Usage type</th><th scope="col" class="num">Production</th><th scope="col" class="num">Sandbox</th><th scope="col" class="per">Unit</th></tr></thead>
      <tbody>${flexRows}</tbody>
    </table>`;

  const erRow = (key, label) => `
    <tr data-rc="p:${key}"><th scope="row">${esc(label)}</th><td class="num">${TIERS[key].er}</td><td class="per">per 2K tokens</td></tr>`;
  $('rc-einstein').innerHTML = `
    <table class="rc-table">
      <thead><tr><th scope="col">Usage type</th><th scope="col" class="num">Einstein Requests</th><th scope="col" class="per">Unit</th></tr></thead>
      <tbody>
        <tr class="rc-group"><td colspan="3">Bring Your Own Large Language Models</td></tr>
        ${erRow('Starter', 'Starter Prompts')}
        <tr class="rc-group"><td colspan="3">Salesforce-enabled foundational LLMs</td></tr>
        ${erRow('Basic', 'Basic Prompts')}
        ${erRow('Standard', 'Standard Prompts')}
        ${erRow('Advanced', 'Advanced Prompts')}
      </tbody>
    </table>
    <p class="table-note">Actions are not metered in Einstein Requests. Starter was reduced from 7 to 4 ER on Oct 24, 2025, and Standard stayed at 10 ER.</p>`;
}

function buildModelGrid() {
  const total = ['Basic', 'Standard', 'Advanced'].reduce((n, k) => n + MODELS[k].length, 0);
  $('models-sub').textContent = `${total} Salesforce-managed models, per Large Language Model Support (checked ${MODELS_CHECKED}). Starter covers any model the customer brings.`;
  $('model-grid').innerHTML = Object.entries(TIERS).map(([key, t]) => {
    const models = MODELS[key];
    const chips = models
      ? models.map(m => `<span class="chip-static">${esc(m)}</span>`).join('')
      : '<span class="chip-static">Any BYOLLM integration</span>';
    return `
      <article class="model-card">
        <header>
          <h3>${esc(t.name)}</h3>
          <span class="model-count">${models ? `${models.length} models` : 'BYOLLM'}</span>
        </header>
        <div class="model-rates"><span class="tag tag-fc">${t.fc} FC</span><span class="tag tag-er">${t.er} ER</span><span class="model-per">per 2K tokens</span></div>
        <div class="chips">${chips}</div>
      </article>`;
  }).join('');
}

function buildRerouted() {
  const tierTag = t => `<span class="tier-tag tier-${t.toLowerCase()}">${t}</span>`;
  $('rerouted').innerHTML = `
    <h3>Deprecated &amp; rerouted</h3>
    <p>Calls to these models now run on the replacement. Where the tier changes, check which usage type is billed before you size on the old model.</p>
    <ul class="reroute-list">${REROUTED.map(r => `
      <li class="${r.fromTier !== r.toTier ? 'is-shift' : ''}">
        <span class="rr-from">${esc(r.from)} ${tierTag(r.fromTier)}</span>
        <span class="rr-arrow" aria-label="reroutes to">→</span>
        <span class="rr-to">${esc(r.to)} ${tierTag(r.toTier)}</span>
        <span class="rr-date">${esc(r.date)}</span>
      </li>`).join('')}
    </ul>`;
}

/* ════════════════════════════════════════════════════════
   RENDER (on every state change)
   ════════════════════════════════════════════════════════ */

function renderQuick(containerId, values, current) {
  const box = $(containerId);
  const key = values.join(',');
  if (box.dataset.set !== key) { // rebuild only when the set changes, so focus survives
    box.dataset.set = key;
    box.innerHTML = values.map(v =>
      `<button type="button" class="chip" data-value="${v}">${fmt(v)}</button>`).join('');
  }
  box.querySelectorAll('button').forEach(b => {
    const on = Number(b.dataset.value) === current;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function renderInputs() {
  const kind = effectiveKind();
  const unit = UNITS[state.system];
  document.body.dataset.system = state.system;

  // Step 2: kind selector vs Einstein note
  $('kind-seg').hidden = state.system === 'einstein';
  $('er-note').hidden  = state.system !== 'einstein';
  $('kind-sub').textContent = state.system === 'einstein'
    ? 'Einstein Requests are billed per 2K tokens of prompts.'
    : 'Prompts are billed per 2K tokens. Actions are billed per call.';

  $('card-tier').hidden   = kind !== 'prompts';
  $('card-volume').hidden = kind !== 'prompts';
  $('card-action').hidden = kind !== 'actions';
  $('card-count').hidden  = kind !== 'actions';

  // Tier rates follow the selected meter
  Object.keys(TIERS).forEach(k => { $(`tier-rate-${k}`).textContent = `${TIERS[k][unit.rateKey]} ${unit.short}`; });
  const models = MODELS[state.tier];
  $('tier-models-label').textContent = models
    ? `${models.length} models in ${TIERS[state.tier].name}`
    : 'Starter covers any model you bring';
  $('tier-model-chips').innerHTML = models
    ? models.map(m => `<span class="chip-static">${esc(m)}</span>`).join('')
    : '<span class="chip-static">Any BYOLLM integration</span>';

  // Volume
  $('volume-unit').textContent = state.mode;
  $('volume').placeholder = state.mode === 'words' ? 'e.g. 1,500' : 'e.g. 2,000';
  $('volume-caption').innerHTML = state.mode === 'words'
    ? 'Converted at 1 token ≈ 0.75 words, so 1,500 words ≈ 2,000 tokens = 1 chunk.'
    : 'For accuracy, use exact counts from API logs or a <a href="https://platform.openai.com/tokenizer" target="_blank" rel="noopener">tokenizer</a>.';
  renderQuick('volume-quick', QUICK[state.mode], state.volume);

  // Actions
  const a = ACTIONS[state.action];
  $('env-rate-production').textContent = `${a.production} FC`;
  $('env-rate-sandbox').textContent    = `${a.sandbox} FC`;
  $('count-unit').textContent = a.units;
  renderQuick('count-quick', QUICK.count, state.count);
}

function renderResults(est) {
  const { unit } = est;
  $('result-kicker').textContent = `Estimated ${unit.long}`;
  $('result-unit').textContent = unit.short;

  const show = est.ready;
  $('bands').hidden = !show;
  $('breakdown-panel').hidden = !show;
  $('steps-panel').hidden = !show;
  $('copy-btn').disabled = !show;
  $('result-card').classList.toggle('is-empty', !show);

  if (!show) {
    $('result-value').textContent = '—';
    $('result-formula').textContent = effectiveKind() === 'prompts'
      ? 'Pick a quick size or type a volume to see the estimate.'
      : 'Pick a quick size or type a number of calls to see the estimate.';
    $('warnings').innerHTML = '';
    $('mb-value').textContent = '—';
    return;
  }

  $('result-value').textContent = fmt(est.total);
  $('result-formula').textContent = est.formula;
  const r = calcRange(est.total);
  $('band-low').textContent  = fmt(r.low);
  $('band-mid').textContent  = fmt(r.mid);
  $('band-high').textContent = fmt(r.high);

  const icons = { info: 'i', warn: '!', alert: '!' };
  $('warnings').innerHTML = est.warnings.map(w => `
    <div class="callout callout-${w.type}" role="note">
      <span class="callout-icon" aria-hidden="true">${icons[w.type]}</span>
      <div><strong>${esc(w.title)}</strong><span>${esc(w.msg)}</span></div>
    </div>`).join('');

  $('breakdown').innerHTML = est.breakdown.map(([k, v, note], i, all) => `
    <div class="bd-row${i === all.length - 1 ? ' bd-total' : ''}">
      <dt>${esc(k)}</dt>
      <dd>${esc(v)}${note ? `<small>${esc(note)}</small>` : ''}</dd>
    </div>`).join('');

  $('steps').innerHTML = est.steps.map(s => `
    <li class="step-item"><span class="dot dot-${s.p}" aria-hidden="true"></span>
      <div><strong>${esc(s.title)}</strong><span>${esc(s.desc)}</span></div></li>`).join('');

  $('mb-label').textContent = est.subject;
  $('mb-value').textContent = `${fmt(est.total)} ${unit.short}`;
}

function renderRateCard() {
  const rc = document.querySelector('input[name="rc"]:checked').value;
  $('rc-flex').hidden = rc !== 'flex';
  $('rc-einstein').hidden = rc !== 'einstein';
  $('rate-card-sub').textContent = rc === 'flex'
    ? `Flex Credits multipliers, checked against the official rate card on ${RATE_CARD_CHECKED}. Your current selection is highlighted.`
    : 'Einstein Requests multipliers, effective Oct 24, 2025. Your current selection is highlighted.';
  const activeKey = effectiveKind() === 'prompts' ? `p:${state.tier}` : `a:${state.action}`;
  document.querySelectorAll('.rc-table tr[data-rc]').forEach(tr => {
    tr.classList.toggle('is-active', tr.dataset.rc === activeKey);
  });
}

const DEFAULTS = { ...state };

/* Keep the URL clean: only write a hash once there is an estimate to share,
   and only include settings that differ from the defaults. */
function syncHash() {
  const prompts = effectiveKind() === 'prompts';
  const ready = prompts ? state.volume : state.count;
  const p = new URLSearchParams();
  if (ready) {
    const add = (key, field) => { if (state[field] !== DEFAULTS[field]) p.set(key, state[field]); };
    add('s', 'system');
    if (state.system === 'flex') add('k', 'kind');
    if (prompts) { add('t', 'tier'); add('m', 'mode'); p.set('v', state.volume); }
    else         { add('a', 'action'); add('e', 'env'); p.set('c', state.count); }
  }
  const hash = p.toString();
  const url = location.pathname + location.search + (hash ? `#${hash}` : '');
  if (url !== location.pathname + location.search + location.hash) history.replaceState(null, '', url);
}

let lastEstimate = null;
function render() {
  renderInputs();
  lastEstimate = buildEstimate();
  renderResults(lastEstimate);
  renderRateCard();
  syncHash();
  updateMobileBar();
}

/* ════════════════════════════════════════════════════════
   EVENTS
   ════════════════════════════════════════════════════════ */

function onRadioChange(e) {
  const { name, value } = e.target;
  switch (name) {
    case 'system':
      state.system = value;
      setRadio('rc', value);
      break;
    case 'kind':   state.kind = value; break;
    case 'tier':   state.tier = value; break;
    case 'action': state.action = value; break;
    case 'env':    state.env = value; break;
    case 'rc':     renderRateCard(); return;
    case 'mode': {
      // Convert the current volume so the user keeps their number.
      if (state.volume) {
        state.volume = value === 'tokens'
          ? toTokens(state.volume, 'words')
          : Math.round(state.volume * WORDS_PER_TOKEN);
        $('volume').value = fmt(state.volume);
      }
      state.mode = value;
      break;
    }
    default: return;
  }
  render();
}

function bindNumberInput(inputId, key) {
  const input = $(inputId);
  input.addEventListener('input', () => { state[key] = parseNum(input.value); render(); });
  input.addEventListener('blur',  () => { if (state[key]) input.value = fmt(state[key]); });
}

function bindQuick(containerId, inputId, key) {
  $(containerId).addEventListener('click', e => {
    const btn = e.target.closest('button[data-value]');
    if (!btn) return;
    state[key] = Number(btn.dataset.value);
    $(inputId).value = fmt(state[key]);
    render();
  });
}

async function copyEstimate() {
  const est = lastEstimate;
  if (!est || !est.ready) return;
  const r = calcRange(est.total);
  const text = [
    `Agentforce estimate: ${est.subject} (${est.unit.long})`,
    est.formula,
    `Range: ${fmt(r.low)} (conservative) · ${fmt(r.mid)} (expected) · ${fmt(r.high)} ${est.unit.short} (high usage, budget this)`,
    `Unofficial estimate. Rate card checked ${RATE_CARD_CHECKED}.`,
    location.href,
  ].join('\n');
  const label = $('copy-label');
  try {
    await navigator.clipboard.writeText(text);
    label.textContent = 'Copied';
  } catch {
    label.textContent = 'Copy failed';
  }
  setTimeout(() => { label.textContent = 'Copy'; }, 1600);
}

/* Mobile: show a sticky summary bar while the result card is off-screen. */
let resultVisible = true;
function updateMobileBar() {
  const bar = $('mobile-bar');
  const on = !resultVisible && lastEstimate && lastEstimate.ready;
  bar.classList.toggle('is-visible', !!on);
  bar.setAttribute('aria-hidden', on ? 'false' : 'true');
}

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const pick = (k, allowed) => (allowed.includes(p.get(k)) ? p.get(k) : null);
  state.system = pick('s', ['flex', 'einstein']) || state.system;
  state.kind   = pick('k', ['prompts', 'actions']) || state.kind;
  state.tier   = pick('t', Object.keys(TIERS)) || state.tier;
  state.mode   = pick('m', ['words', 'tokens']) || state.mode;
  state.action = pick('a', Object.keys(ACTIONS)) || state.action;
  state.env    = pick('e', ['production', 'sandbox']) || state.env;
  state.volume = parseNum(p.get('v') || '');
  state.count  = parseNum(p.get('c') || '');
}

/* ════════════════════════════════════════════════════════
   INIT
   ════════════════════════════════════════════════════════ */

function init() {
  readHash();
  $('verified-date').textContent = RATE_CARD_CHECKED;

  buildTierTiles();
  buildActionTiles();
  buildRateCards();
  buildModelGrid();
  buildRerouted();

  setRadio('system', state.system);
  setRadio('kind', state.kind);
  setRadio('mode', state.mode);
  setRadio('env', state.env);
  setRadio('tier', state.tier);
  setRadio('action', state.action);
  setRadio('rc', state.system);
  if (state.volume) $('volume').value = fmt(state.volume);
  if (state.count)  $('count').value  = fmt(state.count);

  document.addEventListener('change', e => { if (e.target.matches('input[type="radio"]')) onRadioChange(e); });
  bindNumberInput('volume', 'volume');
  bindNumberInput('count', 'count');
  bindQuick('volume-quick', 'volume', 'volume');
  bindQuick('count-quick', 'count', 'count');
  $('copy-btn').addEventListener('click', copyEstimate);
  $('to-flex-actions').addEventListener('click', () => {
    state.system = 'flex'; state.kind = 'actions';
    setRadio('system', 'flex'); setRadio('kind', 'actions'); setRadio('rc', 'flex');
    render();
    $('card-action').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      resultVisible = entries[0].isIntersecting;
      updateMobileBar();
    }, { threshold: 0.15 }).observe($('result-card'));
  }

  render();
}

document.addEventListener('DOMContentLoaded', init);
