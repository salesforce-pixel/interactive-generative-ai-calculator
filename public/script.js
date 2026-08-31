// Words are converted to tokens, tokens are billed in 2,000-token prompts, and each
// prompt consumes Flex Credits at a multiplier set by the model's usage type.

const WORDS_PER_TOKEN = 0.75;    // 1 token ~= 0.75 words
const TOKENS_PER_PROMPT = 2000;  // Prompt usage is counted in 2,000-token chunks, rounded up

// Multipliers from the Agentforce Flex Credits Rate Card (effective 10.24.25).
// Prompt usage types bill at the same rate in production and sandbox environments.
const FLEX_CREDIT_MULTIPLIERS = {
    "Starter Prompts": 2,
    "Basic Prompts": 2,
    "Standard Prompts": 4,
    "Advanced Prompts": 16
};

// Salesforce-managed models and the usage type each one is assigned,
// per Large Language Model Support in Salesforce Help.
const MODELS = [
    { provider: "Bedrock (Amazon)", family: "Nova Lite", version: "nova-lite-2024-12-04", usage: "Basic Prompts" },
    { provider: "Bedrock (Amazon)", family: "Nova Pro", version: "nova-pro-2024-12-04", usage: "Standard Prompts" },
    { provider: "Bedrock (Anthropic)", family: "Claude Haiku 4.5", version: "claude-haiku-4-5-20251001", usage: "Standard Prompts" },
    { provider: "Bedrock (Anthropic)", family: "Claude Opus 4.5", version: "claude-opus-4-5-20251101", usage: "Advanced Prompts" },
    { provider: "Bedrock (Anthropic)", family: "Claude Opus 4.6", version: "claude-opus-4-6-2026-02-05", usage: "Advanced Prompts" },
    { provider: "Bedrock (Anthropic)", family: "Claude Opus 4.7", version: "claude-opus-4-7-2026-04-16", usage: "Advanced Prompts" },
    { provider: "Bedrock (Anthropic)", family: "Claude Opus 4.8", version: "claude-opus-4-8-2026-05-28", usage: "Advanced Prompts" },
    { provider: "Bedrock (Anthropic)", family: "Claude Sonnet 4.5", version: "claude-sonnet-4-5-20250929", usage: "Standard Prompts" },
    { provider: "Bedrock (Anthropic)", family: "Claude Sonnet 4.6", version: "claude-sonnet-4-6-2026-02-17", usage: "Standard Prompts" },
    { provider: "Bedrock (Anthropic)", family: "Claude Sonnet 5", version: "anthropic.claude-sonnet-5-2026-06-30", usage: "Standard Prompts" },
    { provider: "Bedrock (NVIDIA)", family: "Nemotron 3 Nano 30B (Beta)", version: "nvidia.nemotron-nano-3-30b", usage: "Basic Prompts" },
    { provider: "Bedrock (NVIDIA)", family: "Nemotron 3 Super 120B (Beta)", version: "nvidia.nemotron-super-3-120b-2026-03-11", usage: "Standard Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT 5.1", version: "gpt-5.1-2025-11-13", usage: "Standard Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT 5.2", version: "gpt-5.2-2025-12-11", usage: "Standard Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT 5.4", version: "gpt-5.4-2026-03-05", usage: "Standard Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT 5.4 Mini", version: "gpt-5.4-mini-2026-03-17", usage: "Basic Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT 5.5", version: "gpt-5.5-2026-04-24", usage: "Advanced Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT 5.6 Luna", version: "gpt-5.6-luna-2026-07-09", usage: "Basic Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT 5.6 Sol", version: "gpt-5.6-sol-2026-07-09", usage: "Advanced Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT 5.6 Terra", version: "gpt-5.6-terra-2026-07-09", usage: "Standard Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT-4.1", version: "gpt-4.1-2025-04-14", usage: "Standard Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT-4.1 Mini", version: "gpt-4.1-mini-2025-04-14", usage: "Basic Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT-4o (GPT 4 Omni)", version: "gpt-4o-2024-11-20", usage: "Standard Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT-4o-mini (GPT 4 Omni Mini)", version: "gpt-4o-mini-2024-07-18", usage: "Basic Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT-5", version: "gpt-5-2025-08-07", usage: "Standard Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "GPT-5 Mini", version: "gpt-5-mini-2025-08-07", usage: "Basic Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "O3", version: "o3-2025-04-16", usage: "Standard Prompts" },
    { provider: "OpenAI and Azure OpenAI", family: "O4 Mini", version: "o4-mini-2025-04-16", usage: "Standard Prompts" },
    { provider: "Vertex AI (Google)", family: "Gemini 2.5 Flash", version: "gemini-2.5-flash-2025-06-17", usage: "Basic Prompts" },
    { provider: "Vertex AI (Google)", family: "Gemini 2.5 Flash Lite", version: "gemini-2.5-flash-lite-2025-07-22", usage: "Basic Prompts" },
    { provider: "Vertex AI (Google)", family: "Gemini 2.5 Pro", version: "gemini-2.5-pro-2025-06-17", usage: "Standard Prompts" },
    { provider: "Vertex AI (Google)", family: "Gemini 3 Flash (Beta)", version: "gemini-3-flash-preview-2025-12-17", usage: "Basic Prompts" },
    { provider: "Vertex AI (Google)", family: "Gemini 3.1 Flash Lite", version: "gemini-3.1-flash-lite-2026-05-07", usage: "Basic Prompts" },
    { provider: "Vertex AI (Google)", family: "Gemini 3.1 Pro (Beta)", version: "gemini-3.1-pro-preview-2026-02-19", usage: "Standard Prompts" },
    { provider: "Vertex AI (Google)", family: "Gemini 3.5 Flash", version: "gemini-3.5-flash-2026-05-19", usage: "Basic Prompts" },
];

const BYO_MODEL = {
    provider: "Bring Your Own Large Language Model",
    family: "BYOLLM (any model you host)",
    version: "byollm",
    usage: "Starter Prompts"
};

function populateModels() {
    const select = document.getElementById('model');
    const groups = {};

    [...MODELS, BYO_MODEL].forEach(model => {
        if (!groups[model.provider]) {
            const group = document.createElement('optgroup');
            group.label = model.provider;
            groups[model.provider] = group;
            select.appendChild(group);
        }
        const option = document.createElement('option');
        option.value = model.version;
        option.textContent = model.family + " \u2014 " + model.usage;
        groups[model.provider].appendChild(option);
    });
}

function findModel(version) {
    return MODELS.find(model => model.version === version) || BYO_MODEL;
}

function calculateFlexCredits(usageType, wordCount) {
    const estimatedTokens = Math.ceil(wordCount / WORDS_PER_TOKEN);

    // Prompts that exceed 2,000 tokens are metered as multiple prompts.
    const prompts = Math.ceil(estimatedTokens / TOKENS_PER_PROMPT);

    const multiplier = FLEX_CREDIT_MULTIPLIERS[usageType];
    const flexCredits = prompts * multiplier;

    return { estimatedTokens, prompts, multiplier, flexCredits };
}

function updateResult() {
    const model = findModel(document.getElementById('model').value);
    const wordCount = parseInt(document.getElementById('wordCount').value);
    const resultTextElement = document.getElementById('resultText');

    if (isNaN(wordCount) || wordCount <= 0) {
        resultTextElement.textContent = "Please enter a valid positive number for word count.";
    } else {
        const result = calculateFlexCredits(model.usage, wordCount);
        resultTextElement.innerHTML = `
            Estimated number of Tokens: ${result.estimatedTokens.toLocaleString()}<br>
            Prompts consumed: ${result.prompts.toLocaleString()} (in 2,000-token chunks)<br>
            Usage type: ${model.usage} (multiplier ${result.multiplier})<br>
            This API call will consume approximately ${result.flexCredits.toLocaleString()} Flex Credits.
        `;
    }
}

populateModels();

document.getElementById('model').addEventListener('change', updateResult);
document.getElementById('wordCount').addEventListener('input', updateResult);

// Initial calculation
updateResult();
