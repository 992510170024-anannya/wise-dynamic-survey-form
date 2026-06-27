import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Button from '../../components/shared/Button.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { reportApi } from '../../api/reportapi.js';
import { useAuth } from '../../contexts/AuthContext.jsx';

const STATUS_OPTIONS = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'];

function getErrorMessage(error, fallback) {
  return error.response?.data?.error?.message
    || error.response?.data?.message
    || error.message
    || fallback;
}

function formatReportValue(value, key) {
  if (value === undefined || value === null || value === '') {
    return '-';
  }

  if (key === 'submitted_at') {
    return new Date(value).toLocaleString();
  }

  if (value === true || value === 'true') {
    return 'Yes';
  }

  if (value === false || value === 'false') {
    return 'No';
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

function ReportDashboard() {
  const { api } = useAuth();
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
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');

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
          setError(getErrorMessage(requestError, 'Unable to load report templates.'));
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
          setError(getErrorMessage(requestError, 'Unable to load report fields.'));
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
      render: (row) => formatReportValue(row[column.key], column.key),
    })),
    [columns]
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

  async function generateReport() {
    if (!templateId) {
      setError('Please select a template.');
      return;
    }

    if (fields.length > 0 && selectedFields.length === 0) {
      setError('Please select at least one field.');
      return;
    }

    setLoading('report');
    setError('');

    try {
      const response = await reports.generate({
        templateId,
        fields: selectedFields,
        filters: cleanFilters(filters),
        workshopId: selectedWorkshop,
        periodMonth,
        periodYear,
        status,
      });

      setColumns(response.columns || []);
      setReportRows(response.rows || response.data || []);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Unable to generate report.'));
      setColumns([]);
      setReportRows([]);
    } finally {
      setLoading('');
    }
  }

  function downloadCSV() {
    if (reportRows.length === 0 || columns.length === 0) {
      setError('No report data available to download.');
      return;
    }

    const csvRows = [
      columns.map((column) => escapeCsvValue(column.label)).join(','),
      ...reportRows.map((row) => columns
        .map((column) => {
          const value = column.key === 'submitted_at'
            ? formatReportValue(row[column.key], column.key).replace(/^-$/, '')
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

  return (
    <AppLayout>
      <PageHeader
        title="Reports"
        subtitle="Generate scoped reports from submitted workshop data."
        actions={(
          <Button variant="secondary" onClick={downloadCSV} disabled={reportRows.length === 0}>
            Download CSV
          </Button>
        )}
      />

      {error ? <div className="summary-card report-error">{error}</div> : null}

      <div className="card report-card report-controls">
        <div className="filter-toolbar">
          <div className="filter-group grow">
            <label htmlFor="report-template">Template</label>
            <select
              id="report-template"
              value={templateId}
              onChange={(event) => setTemplateId(event.target.value)}
              disabled={busy}
            >
              <option value="">Select Template</option>
              {templates.map((template) => (
                <option key={template.template_id} value={template.template_id}>
                  {template.template_name}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group grow">
            <label htmlFor="report-workshop">Workshop</label>
            <select
              id="report-workshop"
              value={selectedWorkshop}
              onChange={(event) => setSelectedWorkshop(event.target.value)}
              disabled={!templateId || busy}
            >
              <option value="">All Workshops</option>
              {workshops.map((workshop) => (
                <option key={workshop.org_id} value={workshop.org_id}>
                  {workshop.org_code} - {workshop.org_desc}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group compact">
            <label htmlFor="report-month">Month</label>
            <input
              id="report-month"
              type="number"
              min="1"
              max="12"
              value={periodMonth}
              onChange={(event) => setPeriodMonth(event.target.value)}
              disabled={busy}
            />
          </div>

          <div className="filter-group compact">
            <label htmlFor="report-year">Year</label>
            <input
              id="report-year"
              type="number"
              min="2000"
              max="2100"
              value={periodYear}
              onChange={(event) => setPeriodYear(event.target.value)}
              disabled={busy}
            />
          </div>

          <div className="filter-group">
            <label htmlFor="report-status">Status</label>
            <select
              id="report-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              disabled={busy}
            >
              <option value="">All</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>

          <Button onClick={generateReport} disabled={!templateId || busy}>
            {loading === 'report' ? 'Generating...' : 'Generate'}
          </Button>
        </div>
      </div>

      <div className="report-two-column">
        <div className="card report-card">
          <div className="card-heading">
            <div>
              <h3>Field Columns</h3>
              <p>{selectedFields.length} selected</p>
            </div>
            <Button
              variant="ghost"
              onClick={() => setSelectedFields(allFieldsSelected ? [] : fields.map((field) => field.field_key))}
              disabled={fields.length === 0 || busy}
            >
              {allFieldsSelected ? 'Clear' : 'All'}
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
            <p className="report-panel-empty">{loading === 'template' ? 'Loading fields...' : 'Select a template.'}</p>
          )}
        </div>

        <div className="card report-card">
          <div className="card-heading">
            <div>
              <h3>Field Filters</h3>
              <p>{Object.keys(cleanFilters(filters)).length} active</p>
            </div>
            <Button variant="ghost" onClick={() => setFilters({})} disabled={Object.keys(cleanFilters(filters)).length === 0 || busy}>
              Clear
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
            <p className="report-panel-empty">{loading === 'template' ? 'Loading filters...' : 'Select a template.'}</p>
          )}
        </div>
      </div>

      {reportRows.length > 0 ? (
        <Table
          columns={tableColumns}
          rows={reportRows}
          emptyState={<EmptyState title="No report data" message="No submissions match the selected report filters." />}
        />
      ) : (
        <EmptyState title="No report data" message="No submissions match the selected report filters." />
      )}
    </AppLayout>
  );
}

export default ReportDashboard;
