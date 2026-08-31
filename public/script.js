'use strict';

/* ════════════════════════════════════════════════════════
   RATE CARDS  (effective Oct 24, 2025)
   Source: Official Salesforce rate card PDFs + FAQ
   ════════════════════════════════════════════════════════ */

const FLEX_PROMPT_RATES = {
  Starter:  2,   // BYOLLM
  Basic:    2,   // Small optimised models
  Standard: 4,   // GPT-4o, Claude Sonnet, Gemini Pro, etc.
  Advanced: 16,  // Claude Opus 4.x, GPT 5.5 / 5.6 Sol — metered since Jul 21, 2026
};

const FLEX_ACTION_RATES = {
  Standard: {
    production: 20,
    sandbox:    16,
  },
  Custom: {
    production: 20,
    sandbox:    16,
  },
  // NOTE: the Oct 24, 2025 Flex Credits Rate Card lists only Standard and Custom
  // Action multipliers. The voice figures below are retained from the original
  // build and are not published on that card — verify before customer use.
  StandardVoice: {
    production: 30,
    sandbox:    24,
  },
  CustomVoice: {
    production: 30,
    sandbox:    24,
  },
};

const EINSTEIN_RATES = {
  Starter:  4,
  Basic:    4,
  Standard: 10,
  Advanced: 38,
};

/* ════════════════════════════════════════════════════════
   MODEL LISTS
   Source: Large Language Model Support (Salesforce Help),
   the live model-to-usage-type mapping. Retired models are
   excluded; (Beta) labels are kept as the article has them.
   ════════════════════════════════════════════════════════ */

const MODELS = {
  Standard: [
    "Nova Pro", "Claude Haiku 4.5", "Claude Sonnet 4.5", "Claude Sonnet 4.6",
    "Claude Sonnet 5", "Nemotron 3 Super 120B (Beta)", "GPT 5.1", "GPT 5.2", "GPT 5.4",
    "GPT 5.6 Terra", "GPT-4.1", "GPT-4o (GPT 4 Omni)", "GPT-5", "O3", "O4 Mini",
    "Gemini 2.5 Pro", "Gemini 3.1 Pro (Beta)",
  ],
  Basic: [
    "Nova Lite", "Nemotron 3 Nano 30B (Beta)", "GPT 5.4 Mini", "GPT 5.6 Luna",
    "GPT-4.1 Mini", "GPT-4o-mini (GPT 4 Omni Mini)", "GPT-5 Mini", "Gemini 2.5 Flash",
    "Gemini 2.5 Flash Lite", "Gemini 3 Flash (Beta)", "Gemini 3.1 Flash Lite",
    "Gemini 3.5 Flash",
  ],
  Advanced: [
    "Claude Opus 4.5", "Claude Opus 4.6", "Claude Opus 4.7", "Claude Opus 4.8", "GPT 5.5",
    "GPT 5.6 Sol",
  ],
  Starter:  null,   // BYOLLM — any model the customer hosts
};

/* ════════════════════════════════════════════════════════
   CONSTANTS
   ════════════════════════════════════════════════════════ */

const TOKENS_PER_WORD  = 1 / 0.75;
const TOKENS_PER_CHUNK = 2000;

/* ════════════════════════════════════════════════════════
   STATE
   ════════════════════════════════════════════════════════ */

let state = {
  system:            'flex',        // 'flex' | 'einstein'
  creditType:        'prompts',     // 'prompts' | 'actions'
  flexInputMode:     'words',       // 'words' | 'tokens'
  einsteinInputMode: 'words',
  actionEnv:         'production',
};

/* ════════════════════════════════════════════════════════
   CORE CALCULATIONS — pure functions, no DOM side effects
   ════════════════════════════════════════════════════════ */

function resolveTokens(value, mode) {
  if (mode === 'words') {
    const tokens = Math.ceil(value * TOKENS_PER_WORD);
    return { tokens, words: value };
  }
  return { tokens: value, words: Math.round(value * 0.75) };
}

function calcFlexPrompts({ usageType, value, mode }) {
  const { tokens, words } = resolveTokens(value, mode);
  const chunks     = Math.ceil(tokens / TOKENS_PER_CHUNK);
  const multiplier = FLEX_PROMPT_RATES[usageType];
  const credits    = chunks * multiplier;
  return { credits, tokens, words, chunks, multiplier, unit: 'Flex Credits' };
}

function calcFlexActions({ actionType, actionCount, environment }) {
  const rate = FLEX_ACTION_RATES[actionType]?.[environment];
  const credits = actionCount * rate;
  return { credits, actionCount, actionType, rate, environment, unit: 'Flex Credits' };
}

function calcEinsteinRequests({ usageType, value, mode }) {
  const { tokens, words } = resolveTokens(value, mode);
  const chunks     = Math.ceil(tokens / TOKENS_PER_CHUNK);
  const multiplier = EINSTEIN_RATES[usageType];
  const requests   = chunks * multiplier;
  return { credits: requests, tokens, words, chunks, multiplier, unit: 'Einstein Requests' };
}

function calcRange(expected) {
  return {
    low:  Math.round(expected * 0.8),
    mid:  expected,
    high: Math.round(expected * 1.5),
  };
}

/* ════════════════════════════════════════════════════════
   CONTEXT WARNINGS
   ════════════════════════════════════════════════════════ */

function buildWarnings(result, ctx) {
  const warnings = [];

  if ((ctx.mode === 'words' && ctx.system !== 'actions') ||
      (ctx.system === 'flex' && ctx.creditType === 'prompts' && state.flexInputMode === 'words') ||
      (ctx.system === 'einstein' && state.einsteinInputMode === 'words')) {
    warnings.push({
      type: 'info',
      title: 'Word count approximation',
      msg: 'Using 1 token ≈ 0.75 words. For proposals or contracts, use actual token counts from API logs or a tokenizer tool.',
    });
  }

  const inputVal = ctx.inputValue;
  if (inputVal && inputVal >= 500 && inputVal % 500 === 0) {
    warnings.push({
      type: 'warn',
      title: 'Round number detected',
      msg: `${inputVal.toLocaleString()} is likely an estimate. Run test conversations to measure actual usage before committing.`,
    });
  }

  if (ctx.usageType === 'Advanced') {
    warnings.push({
      type: 'alert',
      title: 'Advanced is the premium tier',
      msg: 'Advanced prompts bill at 16 FC / 38 ER — 4x the Standard rate. Confirm the workload actually needs an Advanced model (Claude Opus 4.x, GPT 5.5, GPT 5.6 Sol) before sizing at this rate.',
    });
  }

  if (ctx.usageType === 'Starter') {
    warnings.push({
      type: 'info',
      title: 'BYOLLM selected',
      msg: 'Confirm the customer has their own LLM integration capability and infrastructure before sizing with this tier.',
    });
  }

  if (result.credits > 10000 && ctx.creditType !== 'actions') {
    warnings.push({
      type: 'warn',
      title: 'Large estimate',
      msg: `${result.credits.toLocaleString()} ${result.unit} is substantial. Validate with actual pilot data before finalising any contract.`,
    });
  }

  if (ctx.creditType === 'actions' && ctx.environment === 'production' && ctx.actionCount < 100) {
    const sandboxRate = FLEX_ACTION_RATES[ctx.actionType]?.sandbox;
    warnings.push({
      type: 'info',
      title: 'Consider sandbox for testing',
      msg: `Sandbox ${ctx.actionTypeLabel.toLowerCase()} cost ${sandboxRate} FC vs ${result.rate} FC in Production. Use Sandbox for PoC and testing phases.`,
    });
  }

  if (ctx.creditType === 'actions' && ctx.actionCount > 10000) {
    warnings.push({
      type: 'warn',
      title: 'High action volume',
      msg: `${ctx.actionCount.toLocaleString()} calls is significant. Have you discussed error handling, retry logic, and seasonal peaks with the customer?`,
    });
  }

  return warnings;
}

/* ════════════════════════════════════════════════════════
   NEXT STEPS
   ════════════════════════════════════════════════════════ */

function buildNextSteps(result, ctx) {
  const steps  = [];
  const unit   = result.unit;
  const highVal = Math.round(result.credits * 1.5);

  if (state.flexInputMode === 'words' || state.einsteinInputMode === 'words' ||
      (ctx.inputValue && ctx.inputValue % 1000 === 0)) {
    steps.push({
      priority: 'high',
      title: 'Run test conversations',
      desc: 'Execute 50–100 real conversations with the customer to measure actual token usage and validate your estimates.',
    });
  } else {
    steps.push({
      priority: 'medium',
      title: 'Validate token measurements',
      desc: 'Confirm token counts come from real API logs or a tokenizer — not from estimation.',
    });
  }

  steps.push({
    priority: 'high',
    title: 'Budget for the high-usage scenario',
    desc: `Plan for ${highVal.toLocaleString()} ${unit} (+50% buffer) to cover real-world variance, retries, and growth.`,
  });

  steps.push({
    priority: 'high',
    title: 'Implement usage monitoring',
    desc: 'Set up Digital Wallet dashboards to track daily and weekly consumption during the first 30–60 days post-launch.',
  });

  if (ctx.usageType === 'Standard' || ctx.usageType === 'Advanced') {
    steps.push({
      priority: 'medium',
      title: 'Confirm LLM tier requirement',
      desc: `Validate that ${ctx.usageType} tier models are required. Basic tier models may meet the use case at lower cost.`,
    });
  }

  steps.push({
    priority: 'medium',
    title: 'Schedule quarterly reviews',
    desc: 'Review actual vs estimated consumption quarterly and adjust the forecast based on real data.',
  });

  steps.push({
    priority: 'low',
    title: 'Document all assumptions',
    desc: 'Record avg. conversation length, daily active users, and response complexity for future reference.',
  });

  return steps;
}

/* ════════════════════════════════════════════════════════
   DOM RENDER HELPERS
   ════════════════════════════════════════════════════════ */

function el(id) { return document.getElementById(id); }

function renderWarnings(warnings) {
  const icons = { info: 'ℹ', warn: '⚠', alert: '🚨' };
  el('context-warnings').innerHTML = warnings.map(w => `
    <div class="ctx-warning ${w.type}">
      <span class="ctx-warning-icon">${icons[w.type]}</span>
      <div class="ctx-warning-body">
        <div class="ctx-warning-title">${w.title}</div>
        <div>${w.msg}</div>
      </div>
    </div>
  `).join('');
}

function renderHero(result) {
  el('result-label').textContent = result.unit;
  el('result-value').textContent = result.credits.toLocaleString();
  el('result-unit').textContent  = result.unit === 'Flex Credits' ? 'FC' : 'ER';
}

function renderFormula(text) {
  el('result-formula').textContent = text;
}

function renderRange(result) {
  const r = calcRange(result.credits);
  el('band-low').textContent  = r.low.toLocaleString();
  el('band-mid').textContent  = r.mid.toLocaleString();
  el('band-high').textContent = r.high.toLocaleString();
  el('range-section').style.display = '';
}

function renderBreakdown(rows) {
  el('breakdown').style.display = '';
  el('breakdown-rows').innerHTML = rows.map(([key, val, note]) => `
    <div class="breakdown-row">
      <span class="bd-key">${key}</span>
      <span class="bd-val">${val}${note ? `<br><span class="bd-note">${note}</span>` : ''}</span>
    </div>
  `).join('');
}

function renderRateCard(system, activeType, activeTier) {
  const isEinstein = system === 'einstein';
  el('rate-card-title').textContent = isEinstein ? 'Einstein Requests rate card' : 'Flex Credits rate card';

  let rows = '';
  if (activeType === 'prompts' || system === 'einstein') {
    const rates  = isEinstein ? EINSTEIN_RATES : FLEX_PROMPT_RATES;
    const unit   = isEinstein ? 'ER' : 'FC';
    const labels = {
      Starter: 'Starter (BYOLLM)',
      Basic:   'Basic prompts',
      Standard:'Standard prompts',
      Advanced:'Advanced prompts',
    };
    rows = Object.entries(rates).map(([tier, rate]) => {
      const active = tier === activeTier ? 'active-tier' : '';
      return `<div class="rate-row ${active}"><span class="rr-label">${labels[tier]}</span><span class="rr-val">${rate} ${unit}</span></div>`;
    }).join('');
  } else {
    rows = [
      ['Standard Action (Production)', 'Standard', 'production'],
      ['Standard Action (Sandbox)', 'Standard', 'sandbox'],
      ['Custom Action (Production)', 'Custom', 'production'],
      ['Custom Action (Sandbox)', 'Custom', 'sandbox'],
      ['Standard Voice Action (Production)', 'StandardVoice', 'production'],
      ['Standard Voice Action (Sandbox)', 'StandardVoice', 'sandbox'],
      ['Custom Voice Action (Production)', 'CustomVoice', 'production'],
      ['Custom Voice Action (Sandbox)', 'CustomVoice', 'sandbox'],
    ].map(([label, type, env]) => {
      const active = activeTier === `${type}:${env}` ? 'active-tier' : '';
      return `<div class="rate-row ${active}"><span class="rr-label">${label}</span><span class="rr-val">${FLEX_ACTION_RATES[type][env]} FC</span></div>`;
    }).join('');
  }

  el('rate-rows').innerHTML = rows;
}

function renderNextSteps(steps) {
  el('next-steps').style.display = '';
  el('next-steps-list').innerHTML = steps.map(s => `
    <div class="step-item">
      <span class="step-dot ${s.priority}"></span>
      <div class="step-text">
        <strong>${s.title}</strong>
        <span>${s.desc}</span>
      </div>
    </div>
  `).join('');
}

/* ── Rate tag pills ── */
function pill(cls, rate, label) {
  return `<span class="rate-tag ${cls}"><span class="rt-dot"></span><span class="rt-rate">${rate}</span><span class="rt-label">${label}</span></span>`;
}

function renderTierPills(containerId, chipsId, usageType, system) {
  const fcRate = FLEX_PROMPT_RATES[usageType];
  const erRate = EINSTEIN_RATES[usageType];

  let pillsHtml = '';
  if (system === 'flex' || system === 'both') {
    pillsHtml += pill('fc', fcRate + ' FC', 'per 2K tokens');
  }
  if (system === 'einstein' || system === 'both') {
    pillsHtml += pill('er', erRate + ' ER', 'per 2K tokens');
  }
  el(containerId).innerHTML = pillsHtml;

  const models = MODELS[usageType];
  let chipsHtml = '';
  if (models && models.length) {
    chipsHtml = models.map(m => `<span class="readonly-chip">${m}</span>`).join('');
  } else if (usageType === 'Starter') {
    chipsHtml = `<span class="readonly-chip">Any BYOLLM integration</span>`;
  }
  el(chipsId).innerHTML = chipsHtml;
}

function hideResults() {
  el('result-label').textContent = 'Enter values to calculate';
  el('result-value').textContent = '—';
  el('result-unit').textContent  = '';
  el('result-formula').textContent = '';
  el('range-section').style.display = 'none';
  el('breakdown').style.display    = 'none';
  el('next-steps').style.display   = 'none';
  el('context-warnings').innerHTML = '';
}

/* ════════════════════════════════════════════════════════
   MAIN UPDATE
   ════════════════════════════════════════════════════════ */

function updateResult() {
  try {
    if (state.system === 'flex') {
      state.creditType === 'prompts' ? updateFlexPrompts() : updateFlexActions();
    } else {
      updateEinsteinRequests();
    }
  } catch (e) {
    console.error('Calculator error:', e);
    hideResults();
  }
}

function updateFlexPrompts() {
  const usageType = el('usageType').value;
  const mode      = state.flexInputMode;
  const rawInput  = mode === 'words'
    ? parseInt(el('wordCount').value, 10)
    : parseInt(el('tokenCount').value, 10);

  if (isNaN(rawInput) || rawInput <= 0) {
    hideResults();
    renderRateCard('flex', 'prompts', usageType);
    return;
  }

  const result = calcFlexPrompts({ usageType, value: rawInput, mode });
  const ctx    = { system: 'flex', creditType: 'prompts', usageType, mode, inputValue: rawInput };

  renderHero(result);
  renderRange(result);
  renderFormula(
    mode === 'words'
      ? `${rawInput.toLocaleString()} words → ${result.tokens.toLocaleString()} tokens → ${result.chunks} chunks × ${result.multiplier} FC = ${result.credits.toLocaleString()} FC`
      : `${result.tokens.toLocaleString()} tokens → ${result.chunks} chunks × ${result.multiplier} FC = ${result.credits.toLocaleString()} FC`
  );
  renderBreakdown(mode === 'words' ? [
    ['Input (words)',            `${result.words.toLocaleString()} words`],
    ['Estimated tokens',         `${result.tokens.toLocaleString()} tokens`, '÷ 0.75 conversion'],
    ['2K-token chunks',          `${result.chunks}`, `⌈${result.tokens.toLocaleString()} ÷ 2,000⌉`],
    ['Rate (' + usageType + ')', `${result.multiplier} FC per chunk`],
    ['Total',                    `${result.credits.toLocaleString()} Flex Credits`],
  ] : [
    ['Input (tokens)',           `${result.tokens.toLocaleString()} tokens`],
    ['≈ Words',                  `${result.words.toLocaleString()} words`],
    ['2K-token chunks',          `${result.chunks}`, `⌈${result.tokens.toLocaleString()} ÷ 2,000⌉`],
    ['Rate (' + usageType + ')', `${result.multiplier} FC per chunk`],
    ['Total',                    `${result.credits.toLocaleString()} Flex Credits`],
  ]);
  renderRateCard('flex', 'prompts', usageType);
  renderWarnings(buildWarnings(result, ctx));
  renderNextSteps(buildNextSteps(result, ctx));
}

function getActionTypeLabel(actionType) {
  const labels = {
    Standard: 'Standard Action',
    Custom: 'Custom Action',
    StandardVoice: 'Standard Voice Action',
    CustomVoice: 'Custom Voice Action',
  };
  return labels[actionType] || actionType;
}

function updateFlexActions() {
  const actionType  = el('actionType').value;
  const actionCount = parseInt(el('actionCount').value, 10);
  const environment = state.actionEnv;

  if (isNaN(actionCount) || actionCount <= 0) {
    hideResults();
    renderRateCard('flex', 'actions', `${actionType}:${environment}`);
    return;
  }

  const result = calcFlexActions({ actionType, actionCount, environment });
  const actionTypeLabel = getActionTypeLabel(actionType);
  const ctx = {
    system: 'flex',
    creditType: 'actions',
    actionType,
    actionTypeLabel,
    actionCount,
    environment,
  };

  renderHero(result);
  renderRange(result);
  renderFormula(`${actionCount.toLocaleString()} ${actionTypeLabel.toLowerCase()} calls × ${result.rate} FC = ${result.credits.toLocaleString()} FC`);
  renderBreakdown([
    ['Action type',  actionTypeLabel],
    ['Action calls', actionCount.toLocaleString()],
    ['Environment',  environment.charAt(0).toUpperCase() + environment.slice(1)],
    ['Rate',         `${result.rate} FC per call`],
    ['Total',        `${result.credits.toLocaleString()} Flex Credits`],
  ]);
  renderRateCard('flex', 'actions', `${actionType}:${environment}`);
  renderWarnings(buildWarnings(result, ctx));
  renderNextSteps(buildNextSteps(result, ctx));
}

function updateEinsteinRequests() {
  const usageType = el('erUsageType').value;
  const mode      = state.einsteinInputMode;
  const rawInput  = mode === 'words'
    ? parseInt(el('erWordCount').value, 10)
    : parseInt(el('erTokenCount').value, 10);

  if (isNaN(rawInput) || rawInput <= 0) {
    hideResults();
    renderRateCard('einstein', 'prompts', usageType);
    return;
  }

  const result = calcEinsteinRequests({ usageType, value: rawInput, mode });
  const ctx    = { system: 'einstein', creditType: 'prompts', usageType, mode, inputValue: rawInput };

  renderHero(result);
  renderRange(result);
  renderFormula(
    mode === 'words'
      ? `${rawInput.toLocaleString()} words → ${result.tokens.toLocaleString()} tokens → ${result.chunks} chunks × ${result.multiplier} ER = ${result.credits.toLocaleString()} ER`
      : `${result.tokens.toLocaleString()} tokens → ${result.chunks} chunks × ${result.multiplier} ER = ${result.credits.toLocaleString()} ER`
  );
  renderBreakdown(mode === 'words' ? [
    ['Input (words)',            `${result.words.toLocaleString()} words`],
    ['Estimated tokens',         `${result.tokens.toLocaleString()} tokens`, '÷ 0.75 conversion'],
    ['2K-token chunks',          `${result.chunks}`, `⌈${result.tokens.toLocaleString()} ÷ 2,000⌉`],
    ['Rate (' + usageType + ')', `${result.multiplier} ER per chunk`],
    ['Total',                    `${result.credits.toLocaleString()} Einstein Requests`],
  ] : [
    ['Input (tokens)',           `${result.tokens.toLocaleString()} tokens`],
    ['≈ Words',                  `${result.words.toLocaleString()} words`],
    ['2K-token chunks',          `${result.chunks}`, `⌈${result.tokens.toLocaleString()} ÷ 2,000⌉`],
    ['Rate (' + usageType + ')', `${result.multiplier} ER per chunk`],
    ['Total',                    `${result.credits.toLocaleString()} Einstein Requests`],
  ]);
  renderRateCard('einstein', 'prompts', usageType);
  renderWarnings(buildWarnings(result, ctx));
  renderNextSteps(buildNextSteps(result, ctx));
}

/* ════════════════════════════════════════════════════════
   UI STATE SWITCHERS
   ════════════════════════════════════════════════════════ */

function switchSystem(system) {
  state.system = system;
  el('btn-flex').classList.toggle('active', system === 'flex');
  el('btn-einstein').classList.toggle('active', system === 'einstein');
  toggleDisplay('flex-section',         system === 'flex');
  toggleDisplay('einstein-section',     system === 'einstein');
  toggleDisplay('system-note-flex',     system === 'flex');
  toggleDisplay('system-note-einstein', system === 'einstein');
  clearInputs();
  updateResult();
}

function switchCreditType(type) {
  state.creditType = type;
  el('tab-prompts').classList.toggle('active', type === 'prompts');
  el('tab-actions').classList.toggle('active', type === 'actions');
  toggleDisplay('prompts-panel', type === 'prompts');
  toggleDisplay('actions-panel', type === 'actions');
  updateResult();
}

function switchInputMode(mode, system) {
  if (system === 'flex') {
    state.flexInputMode = mode;
    el('mode-words').classList.toggle('active',  mode === 'words');
    el('mode-tokens').classList.toggle('active', mode === 'tokens');
    toggleDisplay('flex-word-group',  mode === 'words');
    toggleDisplay('flex-token-group', mode === 'tokens');
    if (mode === 'words') el('tokenCount').value = '';
    else                  el('wordCount').value  = '';
  } else {
    state.einsteinInputMode = mode;
    el('er-mode-words').classList.toggle('active',  mode === 'words');
    el('er-mode-tokens').classList.toggle('active', mode === 'tokens');
    toggleDisplay('er-word-group',  mode === 'words');
    toggleDisplay('er-token-group', mode === 'tokens');
    if (mode === 'words') el('erTokenCount').value = '';
    else                  el('erWordCount').value  = '';
  }
  updateResult();
}

function setActionEnv(env) {
  state.actionEnv = env;
  el('action-env-prod').classList.toggle('active', env === 'production');
  el('action-env-sand').classList.toggle('active', env === 'sandbox');
  updateResult();
}

function onUsageTypeChange() {
  renderTierPills('tier-pill-row', 'model-chips', el('usageType').value, 'flex');
  updateResult();
}

function onERUsageTypeChange() {
  renderTierPills('er-tier-pill-row', 'er-model-chips', el('erUsageType').value, 'einstein');
  updateResult();
}

/* ════════════════════════════════════════════════════════
   MODEL REFERENCE TIER CARDS
   ════════════════════════════════════════════════════════ */

function buildTierCards() {
  const tiers = [
    {
      id: 'standard', label: 'Standard prompts',
      fc: FLEX_PROMPT_RATES.Standard, er: EINSTEIN_RATES.Standard,
      models: MODELS.Standard, note: null,
    },
    {
      id: 'basic', label: 'Basic prompts',
      fc: FLEX_PROMPT_RATES.Basic, er: EINSTEIN_RATES.Basic,
      models: MODELS.Basic, note: 'New tier as of Oct 24, 2025. Optimised smaller models.',
    },
    {
      id: 'starter', label: 'Starter (BYOLLM)',
      fc: FLEX_PROMPT_RATES.Starter, er: EINSTEIN_RATES.Starter,
      models: null,
      note: 'Bring Your Own Large Language Model. Customer provides LLM infrastructure. ER multiplier reduced from 7 → 4 on Oct 24, 2025.',
    },
    {
      id: 'advanced', label: 'Advanced prompts',
      fc: FLEX_PROMPT_RATES.Advanced, er: EINSTEIN_RATES.Advanced,
      models: MODELS.Advanced,
      note: 'Highest-tier models. New tier as of Oct 24, 2025; Salesforce began metering Advanced prompts on Jul 21, 2026.',
    },
  ];

  el('tier-cards').innerHTML = tiers.map(t => {
    const modelList = t.models
      ? `<ul class="tier-model-list">${t.models.map(m => `<li>${m}</li>`).join('')}</ul>`
      : '';
    const noteEl = t.note ? `<p class="tier-note">${t.note}</p>` : '';
    const warnPill = '';
    return `
      <div class="tier-card" id="tier-card-${t.id}">
        <div class="tier-card-header" onclick="toggleTierCard('${t.id}')">
          <div class="tier-card-top">
            <span class="tier-card-label">${t.label}</span>
            <span class="tier-chevron">▼</span>
          </div>
          <div class="tier-card-rates">
            <span class="rate-tag fc"><span class="rt-dot"></span><span class="rt-rate">${t.fc} FC</span><span class="rt-label">flex credits</span></span>
            <span class="rate-tag er"><span class="rt-dot"></span><span class="rt-rate">${t.er} ER</span><span class="rt-label">einstein req</span></span>
            ${warnPill}
          </div>
        </div>
        <div class="tier-card-body">
          ${modelList}
          ${noteEl}
        </div>
      </div>
    `;
  }).join('');
}

function toggleTierCard(id) {
  el('tier-card-' + id).classList.toggle('open');
}

/* ════════════════════════════════════════════════════════
   UTILITIES
   ════════════════════════════════════════════════════════ */

function toggleDisplay(id, show) {
  const elem = el(id);
  if (!elem) return;
  elem.classList.toggle('hidden', !show);
}

function clearInputs() {
  ['wordCount', 'tokenCount', 'erWordCount', 'erTokenCount', 'actionCount'].forEach(id => {
    const input = el(id);
    if (input) input.value = '';
  });
  hideResults();
}

/* ════════════════════════════════════════════════════════
   INIT
   ════════════════════════════════════════════════════════ */

function init() {
  buildTierCards();
  renderTierPills('tier-pill-row',    'model-chips',    el('usageType').value,   'flex');
  renderTierPills('er-tier-pill-row', 'er-model-chips', el('erUsageType').value, 'einstein');
  renderRateCard('flex', 'prompts', el('usageType').value);
  hideResults();
}

document.addEventListener('DOMContentLoaded', init);