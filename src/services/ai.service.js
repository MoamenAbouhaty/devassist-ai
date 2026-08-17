const env = require('../config/env');
const logger = require('../utils/logger');

/**
 * Dedicated AI service.
 *
 * Responsibility: given a software issue's title/description/code snippet,
 * return a small, structured analysis object:
 *   { probableRootCause, explanation, recommendedActions, confidence, risks }
 *
 * This is intentionally the ONLY place in the codebase that talks to an
 * LLM API. Nothing else constructs prompts or parses model output.
 *
 * Demo mode: if no LLM_API_KEY is configured (or AI_DEMO_MODE=true), this
 * service returns a clearly-labeled, deterministic mock analysis instead of
 * calling a real API. This keeps the whole project runnable for free,
 * without any external account.
 */

function isDemoMode() {
  return env.aiDemoMode || !env.llmApiKey;
}

function buildPrompt(issue) {
  return [
    'You are an assistant that performs a first-pass analysis of a software issue.',
    'Respond ONLY with a JSON object (no markdown, no commentary) with exactly these keys:',
    '{"probableRootCause": string, "explanation": string, "recommendedActions": string[], "confidence": number between 0 and 1, "risks": string[]}',
    '',
    `Title: ${issue.title}`,
    `Language: ${issue.language || 'unknown'}`,
    `Severity: ${issue.severity || 'unknown'}`,
    `Description: ${issue.description}`,
    issue.codeSnippet ? `Code snippet:\n${issue.codeSnippet}` : 'No code snippet provided.',
  ].join('\n');
}

function buildDemoAnalysis(issue) {
  const language = issue.language && issue.language !== 'unknown' ? issue.language : 'the given';

  return {
    probableRootCause: `[DEMO MODE] Likely a logic or state-handling issue in the ${language} code related to "${issue.title}".`,
    explanation:
      '[DEMO MODE] This is a mock analysis generated without calling a real LLM, because no LLM_API_KEY ' +
      'is configured (or AI_DEMO_MODE=true). It illustrates the shape of a real response: a probable ' +
      'cause, a short explanation, concrete next steps, a confidence score, and risks to watch for.',
    recommendedActions: [
      'Reproduce the issue locally with a minimal failing example.',
      'Add temporary logging around the suspected failure point.',
      'Check recent changes to the related module for regressions.',
      'Write a targeted unit test that captures the reported behavior.',
    ],
    confidence: 0.4,
    risks: [
      'This is a demo-mode heuristic, not a real model output.',
      'Do not treat this analysis as a verified diagnosis.',
    ],
    demoMode: true,
  };
}

function parseModelJson(text) {
  // The model is asked to return raw JSON, but we defensively strip common
  // wrapping like markdown code fences before parsing.
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(cleaned);

  return {
    probableRootCause: String(parsed.probableRootCause ?? 'Unknown'),
    explanation: String(parsed.explanation ?? ''),
    recommendedActions: Array.isArray(parsed.recommendedActions)
      ? parsed.recommendedActions.map(String)
      : [],
    confidence:
      typeof parsed.confidence === 'number'
        ? Math.max(0, Math.min(1, parsed.confidence))
        : 0.5,
    risks: Array.isArray(parsed.risks) ? parsed.risks.map(String) : [],
    demoMode: false,
  };
}

async function callRealLlm(issue) {
  const prompt = buildPrompt(issue);

  const response = await fetch(env.llmApiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.llmApiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: env.llmModel,
      max_tokens: 800,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(`LLM API request failed with status ${response.status}: ${bodyText.slice(0, 200)}`);
  }

  const data = await response.json();
  const textBlock = (data.content || []).find((block) => block.type === 'text');

  if (!textBlock) {
    throw new Error('LLM API response did not contain a text block');
  }

  return parseModelJson(textBlock.text);
}

/**
 * Analyzes a single issue and returns a structured analysis object.
 * Never throws for "demo mode" — only throws if a REAL API call fails.
 */
async function analyzeIssue(issue) {
  if (isDemoMode()) {
    logger.info(`AI service running in DEMO MODE for issue ${issue._id}`);
    return buildDemoAnalysis(issue);
  }

  try {
    return await callRealLlm(issue);
  } catch (err) {
    logger.error(`AI service real LLM call failed for issue ${issue._id}: ${err.message}`);
    throw err;
  }
}

module.exports = { analyzeIssue, isDemoMode, buildPrompt };
