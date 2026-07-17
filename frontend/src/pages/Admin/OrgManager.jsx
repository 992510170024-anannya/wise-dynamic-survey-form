import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useRole } from '../../hooks/useRole.js';

/**
 * Manages organization records and workshop visibility by scope.
 * @returns {JSX.Element}
 */
function OrgManager() {
  const { api } = useAuth();
  const { isRB, isNR } = useRole();
  const location = useLocation();
  const [orgs, setOrgs] = useState([]);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('org_code');

  useEffect(() => {
    api.get('/api/orgs').then((response) => setOrgs(response.data.orgs));
  }, [api]);

  useEffect(() => {
    if (location.state?.message) {
      setMessage(location.state.message);
    }
  }, [location.state]);

  const workshopRows = useMemo(() => orgs.filter((org) => org.org_type === 'WORKSHOP'), [orgs]);
  const zoneRows = useMemo(() => orgs.filter((org) => org.org_type === 'ZONE'), [orgs]);
  const filteredRows = useMemo(() => {
    const zoneMap = new Map(zoneRows.map((zone) => [zone.org_id, zone.org_code]));
    const query = search.trim().toLowerCase();

    return orgs
      .filter((org) => (typeFilter === 'ALL' ? true : org.org_type === typeFilter))
      .filter((org) => {
        if (!query) return true;
        return [
          org.org_code,
          org.org_desc,
          org.org_type,
          org.state,
          org.district,
          zoneMap.get(org.parent_org_id),
        ].some((value) => String(value || '').toLowerCase().includes(query));
      })
      .map((org) => ({
        ...org,
        id: org.org_id,
        parent_zone: zoneMap.get(org.parent_org_id) || (org.org_type === 'ZONE' ? 'Railway Board' : '-'),
      }))
      .sort((left, right) => {
        const leftValue = String(left[sortBy] ?? '').toLowerCase();
        const rightValue = String(right[sortBy] ?? '').toLowerCase();
        return leftValue.localeCompare(rightValue);
      })
      .map((org, index) => ({ ...org, serial_number: index + 1 }));
  }, [orgs, search, sortBy, typeFilter, zoneRows]);

  return (
    <AppLayout>
      <PageHeader
        title={isRB ? 'Workshop Creation Desk' : 'Workshop Directory'}
        subtitle={isRB ? 'Create workshops under the correct zone and keep the Board-wide workshop registry complete.' : 'View and sort the workshops operating within your zonal scope.'}
        actions={isRB ? <Link to="/admin/orgs/new-workshop"><Button>Create Workshop</Button></Link> : null}
      />
      <div className="card-grid org-summary-grid">
        <div className="card metric-card metric-card-compact org-stat-card">
          <span className="org-stat-label">Organization</span>
          <strong>{orgs.length}</strong>
          <p>Total visible units in the current scope.</p>
          <img className="org-stat-icon" src="/org-stat-icon.png" alt="" aria-hidden="true" />
        </div>
        <div className="card metric-card metric-card-compact org-stat-card">
          <span className="org-stat-label">Workshops</span>
          <strong>{workshopRows.length}</strong>
          <p>Workshop units available for template targeting.</p>
          <img className="org-stat-icon" src="/workshop-stat-icon.png" alt="" aria-hidden="true" />
        </div>
      </div>
      {message ? <div className="summary-card">{message}</div> : null}
      <div className="card org-table-panel">
        <div className="card-heading">
          <div>
            <h3>{isRB ? 'Organization Register' : 'Organizations In Scope'}</h3>
            <p>{isNR ? 'Filter and sort all zonal units from one clean list.' : 'Board-level view of zones and workshop units with searchable details.'}</p>
          </div>
          {isNR ? <Badge label="Zone Scope" tone="success" /> : <Badge label="RB Scope" tone="default" />}
        </div>
        <div className="filter-toolbar org-toolbar">
          <div className="filter-group grow">
            <label htmlFor="org-search">Search</label>
            <input id="org-search" value={search} placeholder="Code, name, type, state, district, or zone" onChange={(event) => setSearch(event.target.value)} />
          </div>
          <div className="filter-group">
            <label htmlFor="org-type-filter">Filter</label>
            <select id="org-type-filter" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
              <option value="ALL">All types</option>
              <option value="ZONE">Zones only</option>
              <option value="WORKSHOP">Workshops only</option>
              {isRB ? <option value="RB">Railway Board</option> : null}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="org-sort">Sort</label>
            <select id="org-sort" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="org_code">Code</option>
              <option value="org_desc">Name</option>
              <option value="org_type">Type</option>
              <option value="state">State</option>
              <option value="parent_zone">Parent zone</option>
            </select>
          </div>
        </div>
        <Table
          className="organization-scroll-table"
          columns={[
            { key: 'serial_number', label: 'S. No.' },
            { key: 'org_code', label: 'Code' },
            { key: 'org_type', label: 'Type' },
            { key: 'org_desc', label: 'Description' },
            { key: 'parent_zone', label: 'Parent Zone' },
            { key: 'state', label: 'State' },
            { key: 'district', label: 'District' },
            { key: 'org_level', label: 'Level' },
          ]}
          rows={filteredRows}
          emptyState={<div className="card">No organizations match the current filters.</div>}
        />
      </div>
    </AppLayout>
  );
}

export default OrgManager;
