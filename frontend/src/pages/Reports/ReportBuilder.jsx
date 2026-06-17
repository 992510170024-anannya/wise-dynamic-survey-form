import { useEffect, useMemo, useState } from 'react';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

function formatPeriod(month, year) {
  if (!month || !year) {
    return '-';
  }

  return `${String(month).padStart(2, '0')}/${year}`;
}

function getFieldValue(submission, field) {
  const multiValues = (submission.multi_values || [])
    .filter((value) => Number(value.field_id) === Number(field.field_id))
    .map((value) => value.option_label || value.option_value)
    .filter(Boolean);

  if (multiValues.length > 0) {
    return multiValues.join(', ');
  }

  const singleValue = (submission.values || []).find((value) => Number(value.field_id) === Number(field.field_id));
  return singleValue?.response_value || '';
}

function matchesFieldFilter(value, filterValue, fieldType) {
  const filter = String(filterValue || '').trim();
  if (!filter) {
    return true;
  }

  if (fieldType === 'number') {
    const numericValue = Number(value);
    const numericFilter = Number(filter);
    return !Number.isNaN(numericValue) && !Number.isNaN(numericFilter) && numericValue >= numericFilter;
  }

  return String(value || '').toLowerCase().includes(filter.toLowerCase());
}

function escapeCsv(value) {
  const text = String(value ?? '');
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function ReportBuilder() {
  const { api } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [template, setTemplate] = useState(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedFieldIds, setSelectedFieldIds] = useState([]);
  const [fieldFilters, setFieldFilters] = useState({});
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState('ALL');
  const [workshopSearch, setWorkshopSearch] = useState('');
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [submissionDetails, setSubmissionDetails] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/api/templates'),
      api.get('/api/submissions'),
    ]).then(([templateResponse, submissionResponse]) => {
      const nextTemplates = templateResponse.data.templates || [];
      const nextSubmissions = submissionResponse.data.submissions || [];
      setTemplates(nextTemplates);
      setSubmissions(nextSubmissions);

      const firstTemplateWithSubmissions = nextTemplates.find((item) => (
        nextSubmissions.some((submission) => Number(submission.template_id) === Number(item.template_id))
      ));
      const fallbackTemplate = firstTemplateWithSubmissions || nextTemplates[0];

      if (fallbackTemplate) {
        setSelectedTemplateId(String(fallbackTemplate.template_id));
      }
    });
  }, [api]);

  useEffect(() => {
    if (!selectedTemplateId) {
      setTemplate(null);
      setSubmissionDetails([]);
      return;
    }

    let isActive = true;
    const matchingSubmissions = submissions.filter((submission) => Number(submission.template_id) === Number(selectedTemplateId));

    setLoadingDetails(true);
    setFieldFilters({});

    Promise.all([
      api.get(`/api/templates/${selectedTemplateId}`),
      ...matchingSubmissions.map((submission) => api.get(`/api/submissions/${submission.submission_id}`)),
    ]).then(([templateResponse, ...detailResponses]) => {
      if (!isActive) {
        return;
      }

      const nextTemplate = templateResponse.data.template;
      const nextDetails = detailResponses.map((response) => response.data.submission);
      const collectedFieldIds = new Set();

      nextDetails.forEach((submission) => {
        (submission.values || []).forEach((value) => collectedFieldIds.add(Number(value.field_id)));
        (submission.multi_values || []).forEach((value) => collectedFieldIds.add(Number(value.field_id)));
      });

      setTemplate(nextTemplate);
      setSubmissionDetails(nextDetails);
      setSelectedFieldIds(
        (nextTemplate.fields || [])
          .filter((field) => collectedFieldIds.size === 0 || collectedFieldIds.has(Number(field.field_id)))
          .map((field) => field.field_id)
      );
    }).finally(() => {
      if (isActive) {
        setLoadingDetails(false);
      }
    });

    return () => {
      isActive = false;
    };
  }, [api, selectedTemplateId, submissions]);

  const periods = useMemo(() => {
    const periodSet = new Set(submissionDetails.map((submission) => formatPeriod(submission.period_month, submission.period_year)));
    return [...periodSet].filter((period) => period !== '-').sort().reverse();
  }, [submissionDetails]);

  const selectedFieldSet = useMemo(() => new Set(selectedFieldIds.map(Number)), [selectedFieldIds]);
  const selectedFields = useMemo(() => (
    (template?.fields || []).filter((field) => selectedFieldSet.has(Number(field.field_id)))
  ), [selectedFieldSet, template]);

  const reportRows = useMemo(() => {
    const query = workshopSearch.trim().toLowerCase();

    return submissionDetails
      .filter((submission) => statusFilter === 'ALL' || submission.status === statusFilter)
      .filter((submission) => periodFilter === 'ALL' || formatPeriod(submission.period_month, submission.period_year) === periodFilter)
      .filter((submission) => !query || [
        submission.org_code,
        submission.org_desc,
        submission.submitted_by_username,
      ].some((value) => String(value || '').toLowerCase().includes(query)))
      .map((submission) => {
        const fieldValues = Object.fromEntries(selectedFields.map((field) => [
          field.field_id,
          getFieldValue(submission, field),
        ]));

        return {
          ...submission,
          id: submission.submission_id,
          period: formatPeriod(submission.period_month, submission.period_year),
          fieldValues,
        };
      })
      .filter((row) => selectedFields.every((field) => (
        matchesFieldFilter(row.fieldValues[field.field_id], fieldFilters[field.field_id], field.field_type)
      )));
  }, [fieldFilters, periodFilter, selectedFields, statusFilter, submissionDetails, workshopSearch]);

  const columns = useMemo(() => [
    { key: 'org_code', label: 'Workshop' },
    { key: 'period', label: 'Period' },
    { key: 'status', label: 'Status', render: (row) => <Badge label={row.status} tone={row.status === 'REVIEWED' || row.status === 'APPROVED' ? 'success' : 'warning'} /> },
    ...selectedFields.map((field) => ({
      key: `field_${field.field_id}`,
      label: field.field_label,
      render: (row) => row.fieldValues[field.field_id] || '-',
    })),
  ], [selectedFields]);

  const toggleField = (fieldId) => {
    setSelectedFieldIds((currentIds) => (
      currentIds.map(Number).includes(Number(fieldId))
        ? currentIds.filter((id) => Number(id) !== Number(fieldId))
        : [...currentIds, fieldId]
    ));
  };

  const exportCsv = () => {
    const headers = columns.map((column) => column.label);
    const lines = reportRows.map((row) => columns.map((column) => {
      if (column.key === 'org_code') return row.org_code;
      if (column.key === 'period') return row.period;
      if (column.key === 'status') return row.status;
      const fieldId = Number(column.key.replace('field_', ''));
      return row.fieldValues[fieldId] || '';
    }));
    const csv = [headers, ...lines].map((line) => line.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${template?.template_name || 'wise-report'}.csv`.replace(/[^a-z0-9_.-]+/gi, '_');
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppLayout>
      <PageHeader
        title="Reports"
        subtitle="Generate field-wise reports from form responses received in your accessible scope."
        actions={<button type="button" className="button button-primary" onClick={exportCsv} disabled={reportRows.length === 0}>Export CSV</button>}
      />

      <div className="report-builder-grid">
        <section className="card report-control-panel">
          <div className="card-heading">
            <div>
              <h3>Build Report</h3>
              <p>Select a form, choose received fields, and narrow the response set.</p>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="report-template">Form template</label>
            <select id="report-template" value={selectedTemplateId} onChange={(event) => setSelectedTemplateId(event.target.value)}>
              <option value="">Select a form</option>
              {templates.map((item) => (
                <option key={item.template_id} value={item.template_id}>{item.template_name}</option>
              ))}
            </select>
          </div>

          <div className="report-filter-row">
            <div className="form-group">
              <label htmlFor="report-status">Status</label>
              <select id="report-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">All statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="REVIEWED">Reviewed</option>
                <option value="APPROVED">Approved</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="report-period">Period</label>
              <select id="report-period" value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)}>
                <option value="ALL">All periods</option>
                {periods.map((period) => <option key={period} value={period}>{period}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="report-workshop">Workshop search</label>
            <input
              id="report-workshop"
              value={workshopSearch}
              placeholder="Workshop code or submitter"
              onChange={(event) => setWorkshopSearch(event.target.value)}
            />
          </div>

          <div className="report-section-title">Fields to include</div>
          <div className="report-field-list">
            {(template?.fields || []).map((field) => (
              <label key={field.field_id} className="report-field-option">
                <input
                  type="checkbox"
                  checked={selectedFieldSet.has(Number(field.field_id))}
                  onChange={() => toggleField(field.field_id)}
                />
                <span>
                  <strong>{field.field_label}</strong>
                  <small>{field.field_type}</small>
                </span>
              </label>
            ))}
            {template && template.fields.length === 0 ? <p>No fields are available for this template.</p> : null}
          </div>

          {selectedFields.length > 0 ? (
            <>
              <div className="report-section-title">Field filters</div>
              <div className="report-field-filter-list">
                {selectedFields.map((field) => (
                  <div key={field.field_id} className="form-group">
                    <label htmlFor={`filter-${field.field_id}`}>
                      {field.field_label}
                      {field.field_type === 'number' ? <span>Minimum value</span> : null}
                    </label>
                    <input
                      id={`filter-${field.field_id}`}
                      value={fieldFilters[field.field_id] || ''}
                      placeholder={field.field_type === 'number' ? 'Show values greater than or equal to...' : 'Contains...'}
                      onChange={(event) => setFieldFilters((current) => ({ ...current, [field.field_id]: event.target.value }))}
                    />
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </section>

        <section className="report-results-panel">
          <div className="card report-summary-row">
            <div className="detail-item"><span>Responses</span><strong>{reportRows.length}</strong></div>
            <div className="detail-item"><span>Collected fields</span><strong>{selectedFields.length}</strong></div>
            <div className="detail-item"><span>Template submissions</span><strong>{submissionDetails.length}</strong></div>
          </div>

          {loadingDetails ? (
            <div className="card builder-empty-state">Loading report data...</div>
          ) : (
            <Table
              columns={columns}
              rows={reportRows}
              emptyState={<EmptyState title="No report data" message="Select a template with submissions, choose fields, or relax the filters." />}
            />
          )}
        </section>
      </div>
    </AppLayout>
  );
}

export default ReportBuilder;
