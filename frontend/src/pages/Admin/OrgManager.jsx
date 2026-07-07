import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import Table from '../../components/shared/Table.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { useRole } from '../../hooks/useRole.js';

/**
 * Manages organization records and workshop visibility by scope.
 * @returns {JSX.Element}
 */
function OrgManager() {
  const { api } = useAuth();
  const { t } = useLanguage();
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
        title={isRB ? t('orgManager.titleRB') : t('orgManager.titleNR')}
        subtitle={isRB ? t('orgManager.subtitleRB') : t('orgManager.subtitleNR')}
        actions={isRB ? <Link to="/admin/orgs/new-workshop"><Button>{t('orgManager.createWorkshop')}</Button></Link> : null}
      />
      <div className="card-grid org-summary-grid">
        <div className="card metric-card metric-card-compact org-stat-card">
          <span className="org-stat-label">{t('orgManager.organization')}</span>
          <strong>{orgs.length}</strong>
          <p>{t('ui.orgTotalHelp')}</p>
          <img className="org-stat-icon" src="/org-stat-icon.png" alt="" aria-hidden="true" />
        </div>
        <div className="card metric-card metric-card-compact org-stat-card">
          <span className="org-stat-label">{t('orgManager.workshops')}</span>
          <strong>{workshopRows.length}</strong>
          <p>{t('ui.workshopUnitsHelp')}</p>
          <img className="org-stat-icon" src="/workshop-stat-icon.png" alt="" aria-hidden="true" />
        </div>
      </div>
      {message ? <div className="summary-card">{message}</div> : null}
      <div className="card org-table-panel">
        <div className="card-heading">
          <div>
            <h3>{isRB ? t('ui.organizationRegister') : t('orgManager.filterTitle')}</h3>
            <p>{isNR ? t('orgManager.filterMessageNR') : t('ui.orgFilterMessageRB')}</p>
          </div>
          {isNR ? <Badge label={t('ui.zoneScope')} tone="success" /> : <Badge label={t('ui.rbScope')} tone="default" />}
        </div>
        <div className="filter-toolbar org-toolbar">
          <div className="filter-group grow">
            <label htmlFor="org-search">{t('orgManager.searchLabel')}</label>
            <input id="org-search" value={search} placeholder={t('orgManager.searchPlaceholder')} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <div className="filter-group">
            <label htmlFor="org-type-filter">{t('orgManager.filterLabel')}</label>
            <select id="org-type-filter" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
              <option value="ALL">{t('orgManager.allTypes')}</option>
              <option value="ZONE">{t('orgManager.zonesOnly')}</option>
              <option value="WORKSHOP">{t('orgManager.workshopsOnly')}</option>
              {isRB ? <option value="RB">{t('orgManager.railwayBoardOnly')}</option> : null}
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="org-sort">{t('orgManager.sortByLabel')}</label>
            <select id="org-sort" value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="org_code">{t('orgManager.sortCode')}</option>
              <option value="org_desc">{t('orgManager.sortName')}</option>
              <option value="org_type">{t('orgManager.sortType')}</option>
              <option value="state">{t('orgManager.sortState')}</option>
              <option value="parent_zone">{t('orgManager.sortParent')}</option>
            </select>
          </div>
        </div>
        <Table
          className="organization-scroll-table"
          columns={[
            { key: 'serial_number', label: t('ui.serialNumber') },
            { key: 'org_code', label: t('orgManager.code') },
            { key: 'org_type', label: t('orgManager.type') },
            { key: 'org_desc', label: t('orgManager.description') },
            { key: 'parent_zone', label: t('orgManager.parentZone') },
            { key: 'state', label: t('ui.state') },
            { key: 'district', label: t('orgManager.district') },
            { key: 'org_level', label: t('orgManager.level') },
          ]}
          rows={filteredRows}
          emptyState={<div className="card">{t('orgManager.noMatchingOrgs')}</div>}
        />
      </div>
    </AppLayout>
  );
}

export default OrgManager;
