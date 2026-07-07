import pool from '../config/db.js';
import { FIELD_TYPES, SUBMISSION_STATUS } from '../config/constants.js';
import { createError } from '../utils/errors.js';
import { buildOrgScope } from './scope.service.js';
import { assertTemplateReadAccess, getTemplateById } from './template.service.js';

const NUMERIC_TYPES = new Set([FIELD_TYPES.NUMBER]);
const CATEGORY_TYPES = new Set([
  FIELD_TYPES.SELECT,
  FIELD_TYPES.RADIO,
  FIELD_TYPES.CHECKBOX,
  FIELD_TYPES.MULTI_SELECT,
]);
const TEXT_FILTER_TYPES = new Set([
  FIELD_TYPES.TEXT,
  FIELD_TYPES.TEXTAREA,
  FIELD_TYPES.EMAIL,
  FIELD_TYPES.FILE_UPLOAD,
]);

function parseOptionalInt(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    throw createError(400, 'VALIDATION_ERROR', `${fieldName} must be a number.`);
  }

  return parsed;
}

function parseRequiredInt(value, fieldName) {
  const parsed = parseOptionalInt(value, fieldName);

  if (parsed === null) {
    throw createError(400, 'VALIDATION_ERROR', `${fieldName} is required.`);
  }

  return parsed;
}

function nextParam(params, value) {
  params.push(value);
  return `$${params.length}`;
}

function addResponseFilter(conditions, params, field, rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return;
  }

  const value = String(rawValue).trim();
  if (!value) {
    return;
  }

  const fieldParam = nextParam(params, field.field_id);

  if (field.field_type === FIELD_TYPES.MULTI_SELECT) {
    const valueParam = nextParam(params, value);
    const labelParam = nextParam(params, `%${value}%`);

    conditions.push(`
      EXISTS (
        SELECT 1
        FROM submission_multi_value smv
        JOIN field_option fo ON fo.option_id = smv.option_id
        WHERE smv.submission_id = fs.submission_id
          AND smv.field_id = ${fieldParam}
          AND (fo.option_value = ${valueParam} OR fo.option_label ILIKE ${labelParam})
      )
    `);
    return;
  }

  const isText = TEXT_FILTER_TYPES.has(field.field_type);
  const valueParam = nextParam(params, isText ? `%${value}%` : value);
  conditions.push(`
    EXISTS (
      SELECT 1
      FROM submission_value sv
      WHERE sv.submission_id = fs.submission_id
        AND sv.field_id = ${fieldParam}
        AND sv.response_value ${isText ? 'ILIKE' : '='} ${valueParam}
    )
  `);
}

function addAnalyticsFilters(conditions, params, template, body) {
  const filters = body.filters || {};
  const fieldsByKey = new Map(template.fields.map((field) => [field.field_key, field]));

  Object.entries(filters).forEach(([fieldKey, value]) => {
    const field = fieldsByKey.get(fieldKey);
    if (!field) {
      throw createError(400, 'VALIDATION_ERROR', `Unknown filter field: ${fieldKey}.`);
    }
    addResponseFilter(conditions, params, field, value);
  });

  const workshopId = parseOptionalInt(body.workshopId || filters.workshopId, 'workshopId');
  if (workshopId !== null) {
    conditions.push(`fs.submitted_by_org = ${nextParam(params, workshopId)}`);
  }

  const zoneId = parseOptionalInt(body.zoneId || filters.zoneId, 'zoneId');
  if (zoneId !== null) {
    conditions.push(`o.parent_org_id = ${nextParam(params, zoneId)}`);
  }

  const periodMonth = parseOptionalInt(body.periodMonth || filters.month || filters.periodMonth, 'periodMonth');
  if (periodMonth !== null) {
    if (periodMonth < 1 || periodMonth > 12) {
      throw createError(400, 'VALIDATION_ERROR', 'periodMonth must be between 1 and 12.');
    }
    conditions.push(`fs.period_month = ${nextParam(params, periodMonth)}`);
  }

  const periodYear = parseOptionalInt(body.periodYear || filters.year || filters.periodYear, 'periodYear');
  if (periodYear !== null) {
    if (periodYear < 2000 || periodYear > 2100) {
      throw createError(400, 'VALIDATION_ERROR', 'periodYear must be between 2000 and 2100.');
    }
    conditions.push(`fs.period_year = ${nextParam(params, periodYear)}`);
  }

  const status = body.status || filters.status;
  if (status) {
    const normalizedStatus = String(status).toUpperCase();
    if (!Object.values(SUBMISSION_STATUS).includes(normalizedStatus)) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid submission status.');
    }
    conditions.push(`fs.status = ${nextParam(params, normalizedStatus)}`);
  }
}

async function getScopedSubmissions(user, template, body) {
  const scope = buildOrgScope(user, 'fs.submitted_by_org');
  const params = [...scope.params];
  const conditions = [scope.clause, `fs.template_id = ${nextParam(params, template.template_id)}`];

  addAnalyticsFilters(conditions, params, template, body);

  const result = await pool.query(
    `SELECT
       fs.submission_id,
       fs.period_month,
       fs.period_year,
       fs.status,
       o.org_id,
       o.org_code AS workshop_code,
       o.org_desc AS workshop_name,
       z.org_code AS zone_code,
       z.org_desc AS zone_name
     FROM form_submission fs
     JOIN organization o ON o.org_id = fs.submitted_by_org
     LEFT JOIN organization z ON z.org_id = o.parent_org_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY fs.period_year, fs.period_month, o.org_code
     LIMIT 1000`,
    params
  );

  return result.rows;
}

async function getAggregatedValues(submissionIds, fields) {
  if (submissionIds.length === 0 || fields.length === 0) {
    return [];
  }

  const fieldIds = fields.map((field) => field.field_id);
  const [singleResult, multiResult] = await Promise.all([
    pool.query(
      `SELECT sv.submission_id, sv.field_id, sv.response_value
       FROM submission_value sv
       WHERE sv.submission_id = ANY($1::int[])
         AND sv.field_id = ANY($2::int[])`,
      [submissionIds, fieldIds]
    ),
    pool.query(
      `SELECT smv.submission_id, smv.field_id, fo.option_label AS response_value
       FROM submission_multi_value smv
       JOIN field_option fo ON fo.option_id = smv.option_id
       WHERE smv.submission_id = ANY($1::int[])
         AND smv.field_id = ANY($2::int[])`,
      [submissionIds, fieldIds]
    ),
  ]);

  return [...singleResult.rows, ...multiResult.rows];
}

function incrementCounter(map, key, amount = 1) {
  const normalizedKey = key === undefined || key === null || key === '' ? 'Blank' : String(key);
  map.set(normalizedKey, (map.get(normalizedKey) || 0) + amount);
}

function topCounts(map, limit = 12) {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([label, count]) => ({ label, count }));
}

function buildSummary(template, submissions, values) {
  const fieldsById = new Map(template.fields.map((field) => [field.field_id, field]));
  const submissionsById = new Map(submissions.map((submission) => [submission.submission_id, submission]));
  const statusCounts = new Map();
  const zoneCounts = new Map();
  const workshopCounts = new Map();
  const monthCounts = new Map();
  const numericBuckets = new Map();
  const categoryBuckets = new Map();
  const trendBuckets = new Map();

  submissions.forEach((submission) => {
    incrementCounter(statusCounts, submission.status);
    incrementCounter(zoneCounts, submission.zone_code || 'No zone');
    incrementCounter(workshopCounts, submission.workshop_code);
    incrementCounter(monthCounts, `${submission.period_year}-${String(submission.period_month).padStart(2, '0')}`);
  });

  template.fields.forEach((field) => {
    if (NUMERIC_TYPES.has(field.field_type)) {
      numericBuckets.set(field.field_id, {
        fieldKey: field.field_key,
        label: field.field_label,
        count: 0,
        sum: 0,
        min: null,
        max: null,
      });
    }

    if (CATEGORY_TYPES.has(field.field_type)) {
      categoryBuckets.set(field.field_id, {
        fieldKey: field.field_key,
        label: field.field_label,
        counts: new Map(),
      });
    }
  });

  values.forEach((value) => {
    const field = fieldsById.get(value.field_id);
    const submission = submissionsById.get(value.submission_id);
    if (!field || !submission) {
      return;
    }

    if (NUMERIC_TYPES.has(field.field_type)) {
      const numericValue = Number(value.response_value);
      if (Number.isFinite(numericValue)) {
        const bucket = numericBuckets.get(field.field_id);
        bucket.count += 1;
        bucket.sum += numericValue;
        bucket.min = bucket.min === null ? numericValue : Math.min(bucket.min, numericValue);
        bucket.max = bucket.max === null ? numericValue : Math.max(bucket.max, numericValue);

        const trendKey = `${field.field_id}:${submission.period_year}-${String(submission.period_month).padStart(2, '0')}`;
        const trend = trendBuckets.get(trendKey) || {
          fieldKey: field.field_key,
          label: field.field_label,
          period: `${submission.period_year}-${String(submission.period_month).padStart(2, '0')}`,
          count: 0,
          sum: 0,
        };
        trend.count += 1;
        trend.sum += numericValue;
        trendBuckets.set(trendKey, trend);
      }
    }

    if (CATEGORY_TYPES.has(field.field_type)) {
      incrementCounter(categoryBuckets.get(field.field_id).counts, value.response_value);
    }
  });

  const numericFields = [...numericBuckets.values()]
    .filter((bucket) => bucket.count > 0)
    .map((bucket) => ({
      fieldKey: bucket.fieldKey,
      label: bucket.label,
      count: bucket.count,
      sum: Number(bucket.sum.toFixed(2)),
      average: Number((bucket.sum / bucket.count).toFixed(2)),
      min: bucket.min,
      max: bucket.max,
    }));

  const categoryFields = [...categoryBuckets.values()]
    .filter((bucket) => bucket.counts.size > 0)
    .map((bucket) => ({
      fieldKey: bucket.fieldKey,
      label: bucket.label,
      topValues: topCounts(bucket.counts),
    }));

  const trends = [...trendBuckets.values()].map((trend) => ({
    fieldKey: trend.fieldKey,
    label: trend.label,
    period: trend.period,
    average: Number((trend.sum / trend.count).toFixed(2)),
    sum: Number(trend.sum.toFixed(2)),
    count: trend.count,
  }));

  return {
    template: {
      templateId: template.template_id,
      templateName: template.template_name,
      fieldCount: template.fields.length,
    },
    submissionCount: submissions.length,
    statusCounts: topCounts(statusCounts),
    zoneCounts: topCounts(zoneCounts),
    workshopCounts: topCounts(workshopCounts),
    monthCounts: topCounts(monthCounts, 24).sort((a, b) => a.label.localeCompare(b.label)),
    numericFields,
    categoryFields,
    trends,
    fields: template.fields.map((field) => ({
      fieldKey: field.field_key,
      label: field.field_label,
      fieldType: field.field_type,
    })),
  };
}

function buildFallbackRecommendations(summary) {
  const recommendations = [];
  const firstNumeric = summary.numericFields[0];
  const secondNumeric = summary.numericFields[1];
  const firstCategory = summary.categoryFields[0];

  if (summary.monthCounts.length > 1 && firstNumeric) {
    recommendations.push({
      chartType: 'line',
      title: `${firstNumeric.label} trend by month`,
      xAxis: 'Month',
      yAxis: firstNumeric.label,
      reason: 'Monthly trend data is available and the selected template has a numeric measure.',
      fields: [firstNumeric.fieldKey],
    });
  }

  if (firstCategory) {
    recommendations.push({
      chartType: 'bar',
      title: `${firstCategory.label} distribution`,
      xAxis: firstCategory.label,
      yAxis: 'Submission count',
      reason: 'Categorical fields are best compared with bars so the largest groups are easy to scan.',
      fields: [firstCategory.fieldKey],
    });
  }

  if (summary.statusCounts.length > 1) {
    recommendations.push({
      chartType: 'donut',
      title: 'Submission status mix',
      xAxis: 'Status',
      yAxis: 'Submission count',
      reason: 'The status mix shows whether work is concentrated in draft, submitted, approved, or rejected states.',
      fields: ['status'],
    });
  }

  if (summary.zoneCounts.length > 1 && firstNumeric) {
    recommendations.push({
      chartType: 'grouped-bar',
      title: `${firstNumeric.label} by zone`,
      xAxis: 'Zone',
      yAxis: firstNumeric.label,
      reason: 'Zone-level grouping helps compare performance across the scoped organization hierarchy.',
      fields: [firstNumeric.fieldKey, 'zone'],
    });
  }

  if (secondNumeric) {
    recommendations.push({
      chartType: 'scatter',
      title: `${firstNumeric.label} vs ${secondNumeric.label}`,
      xAxis: firstNumeric.label,
      yAxis: secondNumeric.label,
      reason: 'Comparing two numeric measures can reveal operational tradeoffs or outliers.',
      fields: [firstNumeric.fieldKey, secondNumeric.fieldKey],
    });
  }

  return recommendations.slice(0, 5);
}

function buildFallbackInsights(summary) {
  const insights = [];

  if (summary.submissionCount === 0) {
    return ['No submissions match the selected filters yet. Generate demo data or broaden filters before charting.'];
  }

  if (summary.statusCounts[0]) {
    insights.push(`${summary.statusCounts[0].label} is the most common status with ${summary.statusCounts[0].count} submissions.`);
  }

  if (summary.numericFields[0]) {
    insights.push(`${summary.numericFields[0].label} averages ${summary.numericFields[0].average} across the filtered submissions.`);
  }

  if (summary.categoryFields[0]?.topValues[0]) {
    insights.push(`${summary.categoryFields[0].topValues[0].label} leads ${summary.categoryFields[0].label}.`);
  }

  return insights;
}

function stripJsonFence(text) {
  return String(text || '')
    .replace(/```json/gi, '```')
    .replace(/```/g, '')
    .trim();
}

function extractBalancedJsonCandidates(text) {
  const source = String(text || '');
  const candidates = [];
  const bracketPairs = {
    '{': '}',
    '[': ']',
  };

  for (let start = 0; start < source.length; start += 1) {
    const opener = source[start];
    const closer = bracketPairs[opener];

    if (!closer) continue;

    const stack = [closer];
    let inString = false;
    let escaped = false;

    for (let index = start + 1; index < source.length; index += 1) {
      const char = source[index];

      if (escaped) {
        escaped = false;
        continue;
      }

      if (char === '\\') {
        escaped = true;
        continue;
      }

      if (char === '"') {
        inString = !inString;
        continue;
      }

      if (inString) continue;

      if (bracketPairs[char]) {
        stack.push(bracketPairs[char]);
        continue;
      }

      if (char === stack[stack.length - 1]) {
        stack.pop();

        if (stack.length === 0) {
          candidates.push(source.slice(start, index + 1));
          break;
        }
      }
    }
  }

  return [...new Set(candidates)].sort((left, right) => right.length - left.length);
}

function normalizeRecommendationPayload(parsed) {
  if (!parsed) return null;

  if (Array.isArray(parsed)) {
    return { recommendations: parsed, insights: [] };
  }

  if (Array.isArray(parsed.recommendations)) {
    return parsed;
  }

  if (Array.isArray(parsed.charts)) {
    return {
      recommendations: parsed.charts,
      insights: Array.isArray(parsed.insights) ? parsed.insights : [],
    };
  }

  if (Array.isArray(parsed.suggestions)) {
    return {
      recommendations: parsed.suggestions,
      insights: Array.isArray(parsed.insights) ? parsed.insights : [],
    };
  }

  if (Array.isArray(parsed.choices)) {
    const choiceContent = parsed.choices
      .map((choice) => choice?.message?.content || choice?.text || '')
      .filter(Boolean)
      .join('\n');

    if (choiceContent) {
      return parseJsonFromText(choiceContent);
    }
  }

  if (Array.isArray(parsed.content)) {
    const textContent = parsed.content
      .map((part) => (typeof part === 'string' ? part : part?.text || part?.content || ''))
      .filter(Boolean)
      .join('\n');

    if (textContent) {
      return parseJsonFromText(textContent);
    }
  }

  if (parsed.content) {
    return parseJsonFromText(parsed.content);
  }

  if (parsed.generated_text || parsed.summary_text || parsed.text) {
    return parseJsonFromText(parsed.generated_text || parsed.summary_text || parsed.text);
  }

  return null;
}

function normalizeRecommendation(recommendation, index) {
  if (!recommendation || typeof recommendation !== 'object') return null;

  const chartType = recommendation.chartType
    || recommendation.chart_type
    || recommendation.type
    || recommendation.chart
    || 'bar';

  const title = recommendation.title
    || recommendation.name
    || `Suggested chart ${index + 1}`;

  const xAxis = recommendation.xAxis
    || recommendation.x_axis
    || recommendation.x
    || recommendation.category
    || '';

  const yAxis = recommendation.yAxis
    || recommendation.y_axis
    || recommendation.y
    || recommendation.measure
    || '';

  const fields = recommendation.fields
    || [recommendation.field, recommendation.xField, recommendation.yField, recommendation.x_axis, recommendation.y_axis].filter(Boolean);

  return {
    chartType: String(chartType),
    title: String(title),
    xAxis: String(xAxis || ''),
    yAxis: String(yAxis || ''),
    reason: String(recommendation.reason || recommendation.description || 'Suggested from the selected report summary.'),
    fields: Array.isArray(fields) ? fields.map(String).filter(Boolean) : [],
  };
}

function parseJsonFromText(text) {
  const cleanedText = stripJsonFence(text);

  try {
    return normalizeRecommendationPayload(JSON.parse(cleanedText));
  } catch (error) {
    // Continue to extract JSON from surrounding model prose.
  }

  for (const candidate of extractBalancedJsonCandidates(cleanedText)) {
    try {
      const parsed = normalizeRecommendationPayload(JSON.parse(candidate));

      if (parsed) {
        return parsed;
      }
    } catch (error) {
      // Continue looking for a valid JSON block.
    }
  }

  return null;
}

function shouldUseHuggingFaceRouter(model) {
  return model.includes(':') || /qwen|llama|mistral|mixtral|gemma/i.test(model);
}

async function callHuggingFaceRouter(apiKey, model, prompt) {
  const response = await fetch('https://router.huggingface.co/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'system',
          content: 'You are a railway dashboard analytics assistant. Return only valid JSON without markdown or prose.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 800,
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    throw new Error(`Hugging Face router responded with ${response.status}`);
  }

  const payload = await response.json();
  return payload?.choices?.[0]?.message?.content || JSON.stringify(payload);
}

async function callHuggingFaceLegacyModel(apiKey, model, prompt) {
  const response = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: prompt,
      parameters: {
        max_new_tokens: 600,
        return_full_text: false,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Hugging Face responded with ${response.status}`);
  }

  const payload = await response.json();
  return Array.isArray(payload)
    ? payload.map((item) => item.generated_text || item.summary_text || '').join('\n')
    : payload.generated_text || payload.summary_text || JSON.stringify(payload);
}

async function getHuggingFaceSuggestion(summary, fallback) {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  const model = process.env.HF_ANALYTICS_MODEL || 'google/flan-t5-large';

  if (!apiKey) {
    return {
      ...fallback,
      source: 'fallback',
      model: null,
      warnings: ['HUGGINGFACE_API_KEY is not configured. Rule-based suggestions were used.'],
    };
  }

  const prompt = [
    'Use only the aggregated JSON summary. Do not invent fields, raw rows, or data.',
    'Return ONLY JSON. Do not use markdown fences. Do not add explanations outside JSON.',
    'Required JSON shape: {"recommendations":[{"chartType":"line|bar|donut|grouped-bar|scatter","title":"string","xAxis":"string","yAxis":"string","reason":"string","fields":["field_key"]}],"insights":["string"]}.',
    'Each recommendation must include chartType, title, xAxis, yAxis, reason, fields.',
    'Recommended chartType values are line, bar, donut, grouped-bar, scatter.',
    JSON.stringify(summary),
  ].join('\n\n');

  try {
    const generatedText = shouldUseHuggingFaceRouter(model)
      ? await callHuggingFaceRouter(apiKey, model, prompt)
      : await callHuggingFaceLegacyModel(apiKey, model, prompt);
    const parsed = parseJsonFromText(generatedText);

    if (!parsed || !Array.isArray(parsed.recommendations)) {
      throw new Error('Hugging Face response did not contain valid recommendation JSON.');
    }

    const recommendations = parsed.recommendations
      .map((recommendation, index) => normalizeRecommendation(recommendation, index))
      .filter(Boolean)
      .slice(0, 6);

    if (recommendations.length === 0) {
      throw new Error('Hugging Face response did not contain usable chart recommendations.');
    }

    return {
      recommendations,
      insights: Array.isArray(parsed.insights) ? parsed.insights.map(String).slice(0, 6) : fallback.insights,
      source: 'huggingface',
      model,
      warnings: [],
    };
  } catch (error) {
    return {
      ...fallback,
      source: 'fallback',
      model,
      warnings: [],
      providerWarning: `AI provider unavailable: ${error.message}. Rule-based suggestions were used.`,
    };
  }
}

export async function suggestChartsForReport(user, body = {}) {
  const templateId = parseRequiredInt(body.templateId, 'templateId');
  const template = await getTemplateById(templateId);

  if (!template) {
    throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  }

  await assertTemplateReadAccess(user, template);

  const submissions = await getScopedSubmissions(user, template, body);
  const submissionIds = submissions.map((submission) => submission.submission_id);
  const values = await getAggregatedValues(submissionIds, template.fields);
  const summary = buildSummary(template, submissions, values);
  const fallback = {
    recommendations: buildFallbackRecommendations(summary),
    insights: buildFallbackInsights(summary),
  };
  const aiResult = await getHuggingFaceSuggestion(summary, fallback);

  return {
    template: summary.template,
    submissionCount: summary.submissionCount,
    analyticsSummary: summary,
    ...aiResult,
  };
}

export async function getChartSuggestions(req, res, next) {
  try {
    const result = await suggestChartsForReport(req.user, req.body || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}
