import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import EmptyState from '../../components/shared/EmptyState.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

/**
 * Returns a badge tone for submission workflow statuses.
 * @param {string} status Submission status.
 * @returns {'success' | 'warning' | 'danger' | 'default'}
 */
function getSubmissionTone(status) {
  if (status === 'REVIEWED') {
    return 'success';
  }

  if (status === 'SUBMITTED') {
    return 'warning';
  }

  if (status === 'DRAFT') {
    return 'default';
  }

  return 'danger';
}

/**
 * Lists visible submissions with search, filter, and sorting controls.
 * @returns {JSX.Element}
 */
function SubmissionList() {
  const { api } = useAuth();
  const [submissions, setSubmissions] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('latest');

  useEffect(() => {
    api.get('/api/submissions').then((response) => setSubmissions(response.data.submissions));
  }, [api]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const nextRows = submissions.filter((submission) => {
      const matchesSearch = !query || [
        submission.template_name,
        submission.org_code,
        submission.status,
        String(submission.period_month || ''),
        String(submission.period_year || ''),
      ].some((value) => String(value || '').toLowerCase().includes(query));

      const matchesStatus = statusFilter === 'ALL' || submission.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    nextRows.sort((left, right) => {
      if (sortBy === 'template') {
        return String(left.template_name).localeCompare(String(right.template_name));
      }

      if (sortBy === 'workshop') {
        return String(left.org_code).localeCompare(String(right.org_code));
      }

      return new Date(right.submitted_at || 0).getTime() - new Date(left.submitted_at || 0).getTime();
    });

    return nextRows.map((item) => ({ ...item, id: item.submission_id }));
  }, [search, sortBy, statusFilter, submissions]);

  return (
    <AppLayout>
      <PageHeader title="Submissions" subtitle="Search, filter, and inspect workshop returns across your accessible reporting scope." />
      <div className="filter-toolbar card">
        <div className="filter-group grow">
          <label htmlFor="submission-search">Search</label>
          <input
            id="submission-search"
            placeholder="Template, workshop, status, month, year"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="filter-group">
          <label htmlFor="submission-status">Status</label>
          <select id="submission-status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="ALL">All</option>
            <option value="DRAFT">Draft</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="REVIEWED">Reviewed</option>
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="submission-sort">Sort By</label>
          <select id="submission-sort" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
            <option value="latest">Latest</option>
            <option value="template">Template</option>
            <option value="workshop">Workshop</option>
          </select>
        </div>
      </div>
      <Table
        columns={[
          { key: 'template_name', label: 'Template' },
          { key: 'org_code', label: 'Workshop' },
          { key: 'period', label: 'Period', render: (row) => `${row.period_month || '-'} / ${row.period_year || '-'}` },
          { key: 'status', label: 'Status', render: (row) => <Badge label={row.status} tone={getSubmissionTone(row.status)} /> },
          { key: 'go', label: 'Open', render: (row) => <Link to={`/submissions/${row.submission_id}`} className="inline-link">Open</Link> },
        ]}
        rows={filteredRows}
        emptyState={<EmptyState title="No submissions found" message="Adjust the search or filters, or wait for new workshop filings to appear." />}
      />
    </AppLayout>
  );
}

export default SubmissionList;
