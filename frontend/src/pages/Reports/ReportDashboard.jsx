import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Button from '../../components/shared/Button.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { reportApi } from '../../api/reportapi.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

const STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'];

function getErrorMessage(error, fallback) {
  return error.response?.data?.error?.message
    || error.response?.data?.message
    || error.message
    || fallback;
}

function formatReportValue(value, key, t) {
  if (value === undefined || value === null || value === '') {
    return '-';
  }

  if (key === 'submitted_at') {
    return new Date(value).toLocaleString();
  }

  if (value === true || value === 'true') {
    return t('ui.yes');
  }

  if (value === false || value === 'false') {
    return t('ui.no');
  }

  return String(value);
}

function escapeCsvValue(value) {
  const text = value === undefined || value === null ? '' : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function cleanFilters(filters) {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '')
  );
}

function renderChartMeta(recommendation) {
  const parts = [recommendation.chartType, recommendation.xAxis, recommendation.yAxis].filter(Boolean);
  return parts.join(' / ');
}
function getSuggestionPreviewRows(recommendation, summary) {
  if (!recommendation || !summary) {
    return [];
  }

  const chartType = String(recommendation.chartType || '').toLowerCase();
  const fields = recommendation.fields || [];
  const primaryField = fields[0];

  if (chartType.includes('pie') || chartType.includes('donut') || primaryField === 'status') {
    return summary.statusCounts || [];
  }

  if (chartType.includes('line') && primaryField) {
    return (summary.trends || [])
      .filter((item) => item.fieldKey === primaryField)
      .sort((left, right) => left.period.localeCompare(right.period))
      .map((item) => ({ label: item.period, count: item.average ?? item.sum ?? item.count }))
      .slice(-8);
  }

  if (fields.includes('zone')) {
    return summary.zoneCounts || [];
  }

  const category = (summary.categoryFields || []).find((item) => item.fieldKey === primaryField);
  if (category) {
    return category.topValues || [];
  }

  return summary.monthCounts || [];
}

function getScatterPreviewRows(recommendation, summary, fallbackRows) {
  const fields = recommendation?.fields || [];
  const [xField, yField] = fields;

  if (xField && yField && summary?.trends?.length) {
    const xByPeriod = new Map(
      summary.trends
        .filter((item) => item.fieldKey === xField)
        .map((item) => [item.period, Number(item.average ?? item.sum ?? item.count) || 0])
    );
    const matched = summary.trends
      .filter((item) => item.fieldKey === yField && xByPeriod.has(item.period))
      .map((item) => ({
        label: item.period,
        x: xByPeriod.get(item.period),
        y: Number(item.average ?? item.sum ?? item.count) || 0,
      }))
      .slice(-12);

    if (matched.length > 0) {
      return matched;
    }
  }

  return fallbackRows.map((row, index) => ({
    label: row.label,
    x: index + 1,
    y: Number(row.count) || 0,
  }));
}

function renderSuggestionPreview(recommendation, summary, t) {
  const rows = getSuggestionPreviewRows(recommendation, summary).slice(0, 8);

  if (rows.length === 0) {
    return <p className="ai-preview-empty">{t('ui.noPreviewData')}</p>;
  }

  const values = rows.map((row) => Number(row.count) || 0);
  const maxValue = Math.max(...values, 1);
  const chartType = String(recommendation?.chartType || '').toLowerCase();
  const colors = ['#17264a', '#d96543', '#1f7a4d', '#7a869a', '#f0a733'];

  if (chartType.includes('pie') || chartType.includes('donut')) {
    let cursor = 0;
    const total = rows.reduce((sum, row) => sum + (Number(row.count) || 0), 0) || 1;
    const stops = rows.map((row, index) => {
      const value = Number(row.count) || 0;
      const start = cursor;
      cursor += (value / total) * 100;
      return `${colors[index % colors.length]} ${start}% ${cursor}%`;
    }).join(', ');

    return (
      <div className="ai-preview-donut-wrap">
        <div className="ai-preview-donut" style={{ background: `conic-gradient(${stops})` }} />
        <div className="ai-preview-legend">
          {rows.map((row, index) => (
            <span key={row.label}>
              <i style={{ background: colors[index % colors.length] }} />
              {row.label}: {row.count}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (chartType.includes('scatter')) {
    const points = getScatterPreviewRows(recommendation, summary, rows);
    const xValues = points.map((point) => Number(point.x) || 0);
    const yValues = points.map((point) => Number(point.y) || 0);
    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues, minX + 1);
    const minY = Math.min(...yValues);
    const maxY = Math.max(...yValues, minY + 1);

    return (
      <div className="ai-preview-scatter" role="img" aria-label="Scatter chart preview">
        {points.map((point) => {
          const left = ((Number(point.x) - minX) / (maxX - minX || 1)) * 88 + 6;
          const bottom = ((Number(point.y) - minY) / (maxY - minY || 1)) * 78 + 10;
          return (
            <span
              key={point.label}
              title={`${point.label}: ${point.x}, ${point.y}`}
              style={{ left: `${left}%`, bottom: `${bottom}%` }}
            />
          );
        })}
      </div>
    );
  }

  if (chartType.includes('line')) {
    const width = 420;
    const height = 170;
    const points = rows.map((row, index) => {
      const x = rows.length === 1 ? width / 2 : 28 + (index / (rows.length - 1)) * (width - 56);
      const y = height - 28 - ((Number(row.count) || 0) / maxValue) * (height - 58);
      return { ...row, x, y };
    });
    const polyline = points.map((point) => `${point.x},${point.y}`).join(' ');

    return (
      <div className="ai-preview-line">
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Line chart preview">
          <path className="ai-preview-grid-line" d={`M28 ${height - 28}H${width - 20}`} />
          <polyline points={polyline} />
          {points.map((point) => (
            <circle key={point.label} cx={point.x} cy={point.y} r="4">
              <title>{`${point.label}: ${point.count}`}</title>
            </circle>
          ))}
        </svg>
        <div className="ai-preview-line-labels">
          <span>{rows[0]?.label}</span>
          <span>{rows[rows.length - 1]?.label}</span>
        </div>
      </div>
    );
  }

  if (chartType.includes('grouped') || chartType.includes('stacked')) {
    const average = values.reduce((sum, value) => sum + value, 0) / values.length || 1;

    return (
      <div className="ai-preview-grouped">
        {rows.map((row) => {
          const value = Number(row.count) || 0;
          const benchmark = Math.max(1, average);
          return (
            <div key={row.label} className="ai-preview-group">
              <div>
                <i style={{ height: `${Math.max(10, (value / maxValue) * 100)}%` }} />
                <b style={{ height: `${Math.max(10, (benchmark / maxValue) * 100)}%` }} />
              </div>
              <span title={row.label}>{row.label}</span>
            </div>
          );
        })}
      </div>
    );
  }

  if (chartType.includes('bar')) {
    return (
      <div className="ai-preview-column-bars">
        {rows.map((row, index) => {
          const value = Number(row.count) || 0;
          return (
            <div key={row.label} className="ai-preview-column">
              <i style={{ height: `${Math.max(10, (value / maxValue) * 100)}%`, background: colors[index % colors.length] }} />
              <strong>{value}</strong>
              <span title={row.label}>{row.label}</span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="ai-preview-bars">
      {rows.map((row) => {
        const value = Number(row.count) || 0;
        return (
          <div key={row.label} className="ai-preview-row">
            <span>{row.label}</span>
            <div><i style={{ width: `${Math.max(6, (value / maxValue) * 100)}%` }} /></div>
            <strong>{value}</strong>
          </div>
        );
      })}
    </div>
  );
}

function ReportDashboard() {
  const { api } = useAuth();
  const { t } = useLanguage();
  const reports = useMemo(() => reportApi(api), [api]);
  const [templates, setTemplates] = useState([]);
  const [templateId, setTemplateId] = useState('');
  const [fields, setFields] = useState([]);
  const [selectedFields, setSelectedFields] = useState([]);
  const [filters, setFilters] = useState({});
  const [workshops, setWorkshops] = useState([]);
  const [selectedWorkshop, setSelectedWorkshop] = useState('');
  const [periodMonth, setPeriodMonth] = useState('');
  const [periodYear, setPeriodYear] = useState('');
  const [status, setStatus] = useState('');
  const [columns, setColumns] = useState([]);
  const [reportRows, setReportRows] = useState([]);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadTemplates() {
      setLoading('templates');
      setError('');

      try {
        const nextTemplates = await reports.listTemplates();
        if (active) {
          setTemplates(nextTemplates);
        }
      } catch (requestError) {
        if (active) {
          setError(getErrorMessage(requestError, t('ui.unableLoadTemplates')));
        }
      } finally {
        if (active) {
          setLoading('');
        }
      }
    }

    loadTemplates();

    return () => {
      active = false;
    };
  }, [reports]);

  useEffect(() => {
    let active = true;

    setAiSuggestions(null);
    setActiveSuggestionIndex(0);
    setAiError('');

    if (!templateId) {
      setFields([]);
      setSelectedFields([]);
      setFilters({});
      setWorkshops([]);
      setSelectedWorkshop('');
      setColumns([]);
      setReportRows([]);
      return () => {
        active = false;
      };
    }

    async function loadTemplateConfig() {
      setLoading('template');
      setError('');
      setFields([]);
      setSelectedFields([]);
      setFilters({});
      setWorkshops([]);
      setSelectedWorkshop('');
      setColumns([]);
      setReportRows([]);

      try {
        const [nextFields, nextWorkshops] = await Promise.all([
          reports.getTemplateFields(templateId),
          reports.getTemplateWorkshops(templateId),
        ]);

        if (active) {
          setFields(nextFields);
          setSelectedFields(nextFields.map((field) => field.field_key));
          setWorkshops(nextWorkshops);
        }
      } catch (requestError) {
        if (active) {
          setError(getErrorMessage(requestError, t('ui.unableLoadFields')));
        }
      } finally {
        if (active) {
          setLoading('');
        }
      }
    }

    loadTemplateConfig();

    return () => {
      active = false;
    };
  }, [reports, templateId]);

  const tableColumns = useMemo(
    () => columns.map((column) => ({
      key: column.key,
      label: column.label,
      render: (row) => formatReportValue(row[column.key], column.key, t),
    })),
    [columns, t]
  );

  function updateFilter(fieldKey, value) {
    setFilters((current) => ({
      ...current,
      [fieldKey]: value,
    }));
  }

  function toggleField(fieldKey, checked) {
    setSelectedFields((current) => (
      checked
        ? [...new Set([...current, fieldKey])]
        : current.filter((key) => key !== fieldKey)
    ));
  }

  function buildReportPayload() {
    return {
      templateId,
      fields: selectedFields,
      filters: cleanFilters(filters),
      workshopId: selectedWorkshop,
      periodMonth,
      periodYear,
      status,
    };
  }

  async function generateReport() {
    if (!templateId) {
      setError(t('ui.pleaseSelectTemplate'));
      return;
    }

    if (fields.length > 0 && selectedFields.length === 0) {
      setError(t('ui.pleaseSelectField'));
      return;
    }

    setLoading('report');
    setError('');

    try {
      const response = await reports.generate(buildReportPayload());

      setColumns(response.columns || []);
      setReportRows(response.rows || response.data || []);
    } catch (requestError) {
      setError(getErrorMessage(requestError, t('ui.unableGenerateReport')));
      setColumns([]);
      setReportRows([]);
    } finally {
      setLoading('');
    }
  }

  async function suggestChartsWithAi() {
    if (!templateId) {
      setAiError(t('ui.selectTemplateBeforeAi'));
      return;
    }

    setLoading('ai');
    setAiError('');

    try {
      const response = await reports.suggestCharts(buildReportPayload());
      setAiSuggestions(response);
      setActiveSuggestionIndex(0);
    } catch (requestError) {
      setAiSuggestions(null);
      setAiError(getErrorMessage(requestError, t('ui.unableSuggestCharts')));
    } finally {
      setLoading('');
    }
  }

  function downloadCSV() {
    if (reportRows.length === 0 || columns.length === 0) {
      setError(t('ui.noDataDownload'));
      return;
    }

    const csvRows = [
      columns.map((column) => escapeCsvValue(column.label)).join(','),
      ...reportRows.map((row) => columns
        .map((column) => {
          const value = column.key === 'submitted_at'
            ? formatReportValue(row[column.key], column.key, t).replace(/^-$/, '')
            : row[column.key];
          return escapeCsvValue(value);
        })
        .join(',')),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `WISE_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  function renderFieldFilter(field) {
    if (['select', 'radio', 'multi_select'].includes(field.field_type)) {
      return (
        <select
          value={filters[field.field_key] || ''}
          onChange={(event) => updateFilter(field.field_key, event.target.value)}
        >
          <option value="">All</option>
          {(field.options || []).map((option) => (
            <option key={option.option_id} value={option.option_value}>
              {option.option_label}
            </option>
          ))}
        </select>
      );
    }

    if (field.field_type === 'checkbox') {
      return (
        <select
          value={filters[field.field_key] || ''}
          onChange={(event) => updateFilter(field.field_key, event.target.value)}
        >
          <option value="">All</option>
          <option value="true">Checked</option>
          <option value="false">Unchecked</option>
        </select>
      );
    }

    return (
      <input
        type={field.field_type === 'number' || field.field_type === 'date' ? field.field_type : 'text'}
        value={filters[field.field_key] || ''}
        onChange={(event) => updateFilter(field.field_key, event.target.value)}
      />
    );
  }

  const allFieldsSelected = fields.length > 0 && selectedFields.length === fields.length;
  const busy = Boolean(loading);
  const currentYear = new Date().getFullYear();

  const years = Array.from(
    { length: 10 },
    (_, i) => currentYear - 5 + i
  );
  const recommendations = aiSuggestions?.recommendations || [];
  const activeRecommendation = recommendations[activeSuggestionIndex] || recommendations[0];
  const visibleAiWarnings = (aiSuggestions?.warnings || []).filter((warning) => {
    const warningText = String(warning);
    return !warningText.includes('AI provider unavailable')
      && !warningText.includes('Rule-based suggestions were used');
  });

  return (
    <AppLayout>
      <PageHeader
        title={t('reportsPage.title')}
        subtitle={t('ui.reportsGenerateSubtitle')}
        actions={(
          <Button variant="secondary" onClick={downloadCSV} disabled={reportRows.length === 0}>
            {t('ui.downloadCsv')}
          </Button>
        )}
      />

      {error ? <div className="summary-card report-error">{error}</div> : null}

      <div className="card report-card report-controls">
        <div className="filter-toolbar">
          <div className="filter-group grow">
            <label htmlFor="report-template">{t('ui.template')}</label>
            <select
              id="report-template"
              value={templateId}
              onChange={(event) => setTemplateId(event.target.value)}
              disabled={busy}
            >
              <option value="">{t('ui.selectTemplate')}</option>
              {templates.map((template) => (
                <option key={template.template_id} value={template.template_id}>
                  {template.template_name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group grow">
            <label htmlFor="report-workshop">{t('ui.workshop')}</label>
            <select
              id="report-workshop"
              value={selectedWorkshop}
              onChange={(event) => setSelectedWorkshop(event.target.value)}
              disabled={!templateId || busy}
            >
              <option value="">{t('ui.allWorkshops')}</option>
              {workshops.map((workshop) => (
                <option key={workshop.org_id} value={workshop.org_id}>
                  {workshop.org_code} - {workshop.org_desc}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group compact">
            <label htmlFor="report-month">{t('ui.month')}</label>
            <select
              id="report-month"
              value={periodMonth}
              onChange={(event) => setPeriodMonth(event.target.value)}
              disabled={busy}
            >
              <option value="">{t('ui.month')}</option>
              <option value="1">{t('ui.january')}</option>
              <option value="2">{t('ui.february')}</option>
              <option value="3">{t('ui.march')}</option>
              <option value="4">{t('ui.april')}</option>
              <option value="5">{t('ui.may')}</option>
              <option value="6">{t('ui.june')}</option>
              <option value="7">{t('ui.july')}</option>
              <option value="8">{t('ui.august')}</option>
              <option value="9">{t('ui.september')}</option>
              <option value="10">{t('ui.october')}</option>
              <option value="11">{t('ui.november')}</option>
              <option value="12">{t('ui.december')}</option>
            </select>
          </div>

          <div className="filter-group compact">
            <label htmlFor="report-year">{t('ui.year')}</label>
            <input
              id="report-year"
              type="number"
              min="2000"
              max="2100"
              list="report-year-options"
              value={periodYear}
              onChange={(event) => setPeriodYear(event.target.value)}
              disabled={busy}
            />
            <datalist id="report-year-options">
              {years.map((year) => <option key={year} value={year} />)}
            </datalist>
          </div>

          <div className="filter-group">
            <label htmlFor="report-status">{t('ui.status')}</label>
            <select
              id="report-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              disabled={busy}
            >
              <option value="">{t('ui.all')}</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>

          <Button onClick={generateReport} disabled={!templateId || busy}>
            {loading === 'report' ? t('ui.generating') : t('ui.generate')}
          </Button>
          <Button variant="secondary" onClick={suggestChartsWithAi} disabled={!templateId || busy}>
            {loading === 'ai' ? t('ui.suggesting') : t('ui.suggestCharts')}
          </Button>
        </div>
      </div>

      {aiError ? <div className="summary-card report-error">{aiError}</div> : null}

      {aiSuggestions ? (
        <div className="card report-card ai-report-panel">
          <div className="card-heading">
            <div>
              <h3>{t('ui.aiChartSuggestions')}</h3>
              <p>
                {t('ui.aiSuggestionSummary', {
                  source: aiSuggestions.source === 'huggingface' ? t('ui.huggingFaceAssisted') : t('ui.ruleBasedFallback'),
                  count: aiSuggestions.submissionCount || 0,
                })}
              </p>
            </div>
            {aiSuggestions.model ? <span className="ai-source-badge">{aiSuggestions.model}</span> : null}
          </div>

          {visibleAiWarnings.length > 0 ? (
            <div className="ai-warning-list">
              {visibleAiWarnings.map((warning) => (
                <span key={warning}>{warning}</span>
              ))}
            </div>
          ) : null}

          {recommendations.length > 0 ? (
            <div className="ai-suggestion-layout">
              <div className="ai-suggestion-list">
                {recommendations.map((recommendation, index) => (
                  <button
                    key={`${recommendation.title}-${index}`}
                    type="button"
                    className={`ai-suggestion-card ${index === activeSuggestionIndex ? 'active' : ''}`}
                    onClick={() => setActiveSuggestionIndex(index)}
                  >
                    <span>{recommendation.chartType || t('ui.chart')}</span>
                    <strong>{recommendation.title}</strong>
                    <small>{renderChartMeta(recommendation)}</small>
                  </button>
                ))}
              </div>

              <div className="ai-suggestion-detail">
                <h4>{activeRecommendation?.title}</h4>
                <div className="ai-pointer-panel">
                  <h5>{t('ui.recommendationPointers')}</h5>
                  <ul>
                    <li>
                      <strong>{t('ui.bestChart')}</strong>
                      <span>{activeRecommendation?.chartType || t('ui.chart')}</span>
                    </li>
                    <li>
                      <strong>{t('ui.whyThisChart')}</strong>
                      <span>{activeRecommendation?.reason || '-'}</span>
                    </li>
                    <li>
                      <strong>{t('ui.compareAxis')}</strong>
                      <span>{activeRecommendation?.xAxis || '-'} / {activeRecommendation?.yAxis || '-'}</span>
                    </li>
                    <li>
                      <strong>{t('ui.fieldsUsed')}</strong>
                      <span>{(activeRecommendation?.fields || []).join(', ') || '-'}</span>
                    </li>
                  </ul>
                </div>
                {renderSuggestionPreview(activeRecommendation, aiSuggestions.analyticsSummary, t)}
                <div className="ai-axis-grid">
                  <span>{t('ui.xAxis')}<strong>{activeRecommendation?.xAxis || '-'}</strong></span>
                  <span>{t('ui.yAxis')}<strong>{activeRecommendation?.yAxis || '-'}</strong></span>
                  <span>{t('ui.fields')}<strong>{(activeRecommendation?.fields || []).join(', ') || '-'}</strong></span>
                </div>
              </div>
            </div>
          ) : (
            <p className="report-panel-empty">{t('ui.noChartSuggestions')}</p>
          )}

          {aiSuggestions.insights?.length > 0 ? (
            <div className="ai-insight-strip" aria-label={t('ui.aiInsights')}>
              <strong>{t('ui.aiInsights')}</strong>
              {aiSuggestions.insights.map((insight) => (
                <span key={insight}>{insight}</span>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="report-two-column">
        <div className="card report-card">
          <div className="card-heading">
            <div>
              <h3>{t('ui.fieldColumns')}</h3>
              <p>{t('ui.selectedCount', { count: selectedFields.length })}</p>
            </div>
            <Button
              variant="ghost"
              onClick={() => setSelectedFields(allFieldsSelected ? [] : fields.map((field) => field.field_key))}
              disabled={fields.length === 0 || busy}
            >
              {allFieldsSelected ? t('ui.clear') : t('ui.all')}
            </Button>
          </div>

          {fields.length > 0 ? (
            <div className="report-field-list">
              {fields.map((field) => (
                <label key={field.field_id} className="checkbox-row report-field-option">
                  <input
                    type="checkbox"
                    checked={selectedFields.includes(field.field_key)}
                    onChange={(event) => toggleField(field.field_key, event.target.checked)}
                    disabled={busy}
                  />
                  <span>{field.field_label}</span>
                </label>
              ))}
            </div>
          ) : (
            <p className="report-panel-empty">{loading === 'template' ? t('ui.loadingFields') : t('ui.selectATemplate')}</p>
          )}
        </div>

        <div className="card report-card">
          <div className="card-heading">
            <div>
              <h3>{t('ui.fieldFilters')}</h3>
              <p>{t('ui.activeCount', { count: Object.keys(cleanFilters(filters)).length })}</p>
            </div>
            <Button variant="ghost" onClick={() => setFilters({})} disabled={Object.keys(cleanFilters(filters)).length === 0 || busy}>
              {t('ui.clear')}
            </Button>
          </div>

          {fields.length > 0 ? (
            <div className="report-filter-list">
              {fields.map((field) => (
                <label key={field.field_id}>
                  {field.field_label}
                  {renderFieldFilter(field)}
                </label>
              ))}
            </div>
          ) : (
            <p className="report-panel-empty">{loading === 'template' ? t('ui.loadingFilters') : t('ui.selectATemplate')}</p>
          )}
        </div>
      </div>

      {reportRows.length > 0 ? (
        <div className="report-table-wrapper transpose-table-wrapper">
          <table className="report-table transpose-table">
            <thead>
              <tr>
                <th>{t('ui.field')}</th>
                {reportRows.map((row, index) => (
                  <th key={index}>
                    {row.workshop_code || t('ui.workshopWithNumber', { number: index + 1 })}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {columns.map((column) => (
                <tr key={column.key}>
                  <td>
                    <strong>{column.label}</strong>
                  </td>

                  {reportRows.map((row, index) => (
                    <td key={index}>
                      {formatReportValue(
                        row[column.key],
                        column.key,
                        t
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title={t('ui.noReportData')} message={t('ui.noReportDataMessage')} />
      )}
    </AppLayout>
  );
}

export default ReportDashboard;
