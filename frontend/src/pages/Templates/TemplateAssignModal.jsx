import { useEffect, useMemo, useState } from 'react';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

const FILTERS = ['All', 'Zones', 'Workshops'];

function formatDate(value) {
  if (!value) {
    return '-';
  }

  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function isPastDate(value) {
  if (!value) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const selectedDate = new Date(value);
  selectedDate.setHours(0, 0, 0, 0);
  return selectedDate < today;
}

function TemplateAssignModal({ isOpen, onClose, onSaved, template }) {
  const { api } = useAuth();
  const [orgs, setOrgs] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeShortcut, setActiveShortcut] = useState('');
  const [selectedZoneId, setSelectedZoneId] = useState('');
  const [validFrom, setValidFrom] = useState('');
  const [validTo, setValidTo] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [sortBy, setSortBy] = useState('code');
  const [collapsedZones, setCollapsedZones] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const activeTargets = useMemo(
    () => (template?.targets || []).filter((target) => target.is_active !== false),
    [template]
  );

  const assignedByOrgId = useMemo(() => {
    const map = new Map();
    activeTargets.forEach((target) => {
      map.set(target.target_org_id, target);
    });
    return map;
  }, [activeTargets]);

  const zones = useMemo(
    () => orgs.filter((org) => org.org_type === 'ZONE'),
    [orgs]
  );

  const workshops = useMemo(
    () => orgs.filter((org) => org.org_type === 'WORKSHOP'),
    [orgs]
  );

  const zoneById = useMemo(() => {
    const map = new Map();
    zones.forEach((zone) => {
      map.set(zone.org_id, zone);
    });
    return map;
  }, [zones]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const hasDeadlineError = !validTo || isPastDate(validTo);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setSelectedIds([]);
    setActiveShortcut('');
    setSelectedZoneId('');
    setValidFrom('');
    setValidTo('');
    setSearch('');
    setFilter('All');
    setSortBy('code');
    setCollapsedZones({});
    setMessage('');
    setMessageType('');

    api.get('/api/orgs')
      .then((response) => setOrgs(response.data.orgs || []))
      .catch((error) => {
        setMessage(error.response?.data?.error?.message || error.message || 'Unable to load organisations.');
        setMessageType('error');
      });
  }, [api, isOpen]);

  if (!isOpen || !template) {
    return null;
  }

  const setSelection = (ids) => {
    setSelectedIds([...new Set(ids.filter((id) => !assignedByOrgId.has(id)))]);
  };

  const handleShortcut = (shortcut) => {
    setActiveShortcut(shortcut);

    if (shortcut === 'all-zones') {
      setSelection(zones.map((zone) => zone.org_id));
    }

    if (shortcut === 'all-workshops') {
      setSelection(workshops.map((workshop) => workshop.org_id));
    }

    if (shortcut === 'by-zone') {
      setSelectedZoneId('');
      setSelection([]);
    }
  };

  const handleZoneShortcutChange = (zoneId) => {
    setSelectedZoneId(zoneId);
    const zoneWorkshops = workshops
      .filter((workshop) => String(workshop.parent_org_id) === String(zoneId))
      .map((workshop) => workshop.org_id);
    setSelection(zoneWorkshops);
  };

  const toggleOrg = (orgId) => {
    if (assignedByOrgId.has(orgId)) {
      return;
    }

    setActiveShortcut('');
    setSelectedIds((currentIds) => (
      currentIds.includes(orgId)
        ? currentIds.filter((id) => id !== orgId)
        : [...currentIds, orgId]
    ));
  };

  const selectAllInZone = (zoneId) => {
    const zoneWorkshopIds = workshops
      .filter((workshop) => String(workshop.parent_org_id) === String(zoneId))
      .filter((workshop) => !assignedByOrgId.has(workshop.org_id))
      .map((workshop) => workshop.org_id);

    setActiveShortcut('');
    setSelectedIds((currentIds) => [...new Set([...currentIds, ...zoneWorkshopIds])]);
  };

  const toggleZoneCollapse = (zoneId) => {
    setCollapsedZones((current) => ({
      ...current,
      [zoneId]: !current[zoneId],
    }));
  };

  const visibleOrgs = orgs
    .filter((org) => org.org_type !== 'RB')
    .filter((org) => {
      if (filter === 'Zones') {
        return org.org_type === 'ZONE';
      }

      if (filter === 'Workshops') {
        return org.org_type === 'WORKSHOP';
      }

      return true;
    })
    .filter((org) => {
      const query = search.trim().toLowerCase();
      if (!query) {
        return true;
      }

      const parentZone = zoneById.get(org.parent_org_id);
      return [
        org.org_code,
        org.org_desc,
        org.state,
        org.district,
        parentZone?.org_code,
        parentZone?.org_desc,
      ].some((value) => String(value || '').toLowerCase().includes(query));
    })
    .sort((left, right) => {
      const leftZone = zoneById.get(left.parent_org_id)?.org_code || left.org_code || '';
      const rightZone = zoneById.get(right.parent_org_id)?.org_code || right.org_code || '';
      const leftValue = sortBy === 'name'
        ? left.org_desc
        : sortBy === 'state'
          ? left.state
          : sortBy === 'zone'
            ? leftZone
            : left.org_code;
      const rightValue = sortBy === 'name'
        ? right.org_desc
        : sortBy === 'state'
          ? right.state
          : sortBy === 'zone'
            ? rightZone
            : right.org_code;

      return String(leftValue || '').localeCompare(String(rightValue || ''), 'en', { sensitivity: 'base' });
    });

  const groupedByZone = zones
    .map((zone) => {
      const zoneRows = visibleOrgs.filter((org) => (
        org.org_id === zone.org_id || String(org.parent_org_id) === String(zone.org_id)
      ));

      return {
        zone,
        rows: zoneRows,
      };
    })
    .filter((group) => group.rows.length > 0);

  const ungroupedRows = visibleOrgs.filter((org) => (
    org.org_type === 'ZONE' && !zones.some((zone) => zone.org_id === org.org_id)
  ));

  const handleAssign = async () => {
    if (selectedIds.length === 0 || hasDeadlineError || saving) {
      return;
    }

    setSaving(true);
    setMessage('');
    setMessageType('');

    try {
      await api.post(`/api/templates/${template.template_id}/targets`, {
        target_org_ids: selectedIds,
        valid_from: validFrom || undefined,
        valid_to: validTo,
      });

      setMessage('Assignments saved successfully.');
      setMessageType('success');

      setTimeout(() => {
        onSaved();
        onClose();
      }, 2000);
    } catch (error) {
      setMessage(error.response?.data?.error?.message || error.message || 'Unable to assign template.');
      setMessageType('error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (targetId) => {
    try {
      await api.delete(`/api/templates/${template.template_id}/targets/${targetId}`);
      setMessage('Assignment removed.');
      setMessageType('success');
      onSaved();
    } catch (error) {
      setMessage(error.response?.data?.error?.message || error.message || 'Unable to remove assignment.');
      setMessageType('error');
    }
  };

  const renderOrgRow = (org) => {
    const assignedTarget = assignedByOrgId.get(org.org_id);
    const isSelected = selectedSet.has(org.org_id);

    return (
      <div key={org.org_id} className={`assign-org-row ${isSelected ? 'selected' : ''} ${assignedTarget ? 'assigned' : ''}`}>
        {assignedTarget ? (
          <span className="assign-checkbox-space" />
        ) : (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => toggleOrg(org.org_id)}
            aria-label={`Select ${org.org_code}`}
          />
        )}
        <button
          type="button"
          className="assign-org-main"
          disabled={Boolean(assignedTarget)}
          onClick={() => toggleOrg(org.org_id)}
        >
          <strong>{org.org_code}</strong>
          <span>{org.org_desc}</span>
        </button>
        {org.org_type === 'ZONE' ? (
          <Badge label="Zone" tone="default" />
        ) : (
          <Badge label={org.state || 'State'} tone="default" />
        )}
        {assignedTarget ? <Badge label="Assigned ✓" tone="success" /> : null}
      </div>
    );
  };

  return (
    <div className="assign-modal-backdrop" role="presentation">
      <div className="assign-modal" role="dialog" aria-modal="true" aria-labelledby="assign-modal-title">
        <style>
          {`
            .assign-modal-backdrop {
              position: fixed;
              inset: 0;
              z-index: 1100;
              display: grid;
              place-items: center;
              padding: 20px;
              background: rgba(26, 34, 53, 0.56);
              font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
              font-size: 14px;
            }

            .assign-modal {
              width: min(700px, 100%);
              max-height: 88vh;
              overflow: hidden;
              display: grid;
              grid-template-rows: auto 1fr auto;
              background: #ffffff;
              border-radius: 12px;
              box-shadow: 0 24px 64px rgba(0,0,0,0.18);
              color: #1a2235;
            }

            .assign-modal-header {
              display: flex;
              justify-content: space-between;
              gap: 16px;
              padding: 20px 22px 16px;
              border-bottom: 1px solid #ece8e2;
              background: #ffffff;
            }

            .assign-modal-header h2 {
              margin: 0 0 4px;
              color: #1a2235;
              font-size: 20px;
              line-height: 1.2;
              font-weight: 700;
            }

            .assign-modal-header p,
            .assign-footer-note,
            .assign-muted {
              margin: 0;
              color: #747474;
            }

            .assign-close {
              width: 34px;
              height: 34px;
              border: 1px solid #ded8d0;
              border-radius: 8px;
              background: #ffffff;
              color: #1a2235;
              cursor: pointer;
              font-size: 18px;
              line-height: 1;
            }

            .assign-modal-body {
              overflow: auto;
              display: grid;
              gap: 18px;
              padding: 18px 22px;
              background: #f8f7f4;
            }

            .assign-section {
              display: grid;
              gap: 10px;
            }

            .assign-section-title {
              color: #999999;
              font-size: 11px;
              font-weight: 800;
              letter-spacing: 0.08em;
              text-transform: uppercase;
            }

            .assign-shortcuts {
              display: grid;
              grid-template-columns: repeat(3, minmax(0, 1fr));
              gap: 10px;
            }

            .assign-shortcut-card {
              display: grid;
              gap: 6px;
              text-align: left;
              padding: 13px;
              border: 1px solid #ded8d0;
              border-radius: 8px;
              background: #ffffff;
              cursor: pointer;
              color: #1a2235;
            }

            .assign-shortcut-card.active {
              border-left: 3px solid #c0392b;
              background: #fff5f5;
            }

            .assign-shortcut-icon {
              font-size: 24px;
            }

            .assign-shortcut-card strong {
              font-size: 14px;
            }

            .assign-shortcut-card span:last-child {
              color: #6f6f6f;
              line-height: 1.35;
            }

            .assign-zone-picker,
            .assign-date-grid,
            .assign-toolbar {
              display: grid;
              gap: 10px;
            }

            .assign-date-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }

            .assign-modal label {
              display: grid;
              gap: 6px;
              color: #1a2235;
              font-weight: 700;
            }

            .assign-modal input,
            .assign-modal select {
              width: 100%;
              min-height: 40px;
              border: 1px solid #d9d4cc;
              border-radius: 8px;
              padding: 8px 10px;
              background: #ffffff;
              color: #1a2235;
              font: inherit;
            }

            .assign-modal input:focus,
            .assign-modal select:focus {
              outline: none;
              border-color: #c0392b;
              box-shadow: 0 0 0 3px rgba(192, 57, 43, 0.12);
            }

            .assign-warning {
              color: #c0392b;
              font-weight: 700;
              font-size: 12px;
            }

            .assign-search-row {
              position: relative;
            }

            .assign-search-row span {
              position: absolute;
              left: 12px;
              top: 50%;
              transform: translateY(-50%);
              color: #999999;
            }

            .assign-search-row input {
              padding-left: 36px;
            }

            .assign-filter-row {
              display: flex;
              gap: 8px;
              align-items: center;
              justify-content: space-between;
              flex-wrap: wrap;
            }

            .assign-pills {
              display: flex;
              gap: 8px;
              flex-wrap: wrap;
            }

            .assign-pill {
              border: 1px solid #ded8d0;
              border-radius: 999px;
              background: #ffffff;
              color: #555555;
              padding: 7px 13px;
              cursor: pointer;
              font-weight: 700;
            }

            .assign-pill.active {
              border-color: #c0392b;
              background: #c0392b;
              color: #ffffff;
            }

            .assign-sort {
              width: min(170px, 100%);
            }

            .assign-results {
              display: grid;
              gap: 8px;
            }

            .assign-zone-group {
              overflow: hidden;
              border: 1px solid #e0dbd3;
              border-radius: 8px;
              background: #ffffff;
            }

            .assign-zone-header {
              display: flex;
              justify-content: space-between;
              gap: 10px;
              align-items: center;
              width: 100%;
              border: 0;
              background: #eeeae4;
              color: #1a2235;
              padding: 10px 12px;
              cursor: pointer;
              font: inherit;
              font-weight: 800;
              text-align: left;
            }

            .assign-zone-header-main {
              display: inline-flex;
              gap: 8px;
              align-items: center;
              min-width: 0;
              border: 0;
              background: transparent;
              color: inherit;
              cursor: pointer;
              font: inherit;
              font-weight: inherit;
              padding: 0;
              text-align: left;
            }

            .assign-zone-header-main span:last-child {
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }

            .assign-zone-select {
              border: 0;
              background: transparent;
              color: #c0392b;
              cursor: pointer;
              font: inherit;
              font-weight: 800;
              white-space: nowrap;
            }

            .assign-zone-rows {
              display: grid;
            }

            .assign-org-row {
              display: grid;
              grid-template-columns: auto minmax(0, 1fr) auto auto;
              gap: 10px;
              align-items: center;
              min-height: 48px;
              padding: 9px 12px;
              border-top: 1px solid #f0ece6;
              background: #ffffff;
            }

            .assign-org-row.selected {
              border-left: 3px solid #c0392b;
              background: #fff5f5;
            }

            .assign-org-row.assigned {
              color: #777777;
            }

            .assign-org-row input {
              min-height: auto;
              width: 16px;
              height: 16px;
            }

            .assign-checkbox-space {
              width: 16px;
              height: 16px;
            }

            .assign-org-main {
              display: grid;
              gap: 2px;
              min-width: 0;
              border: 0;
              background: transparent;
              color: inherit;
              text-align: left;
              cursor: pointer;
              font: inherit;
              padding: 0;
            }

            .assign-org-main:disabled {
              cursor: default;
            }

            .assign-org-main strong {
              color: #1a2235;
            }

            .assign-org-main span {
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
              color: #666666;
            }

            .assign-current-list {
              display: grid;
              gap: 8px;
            }

            .assign-current-row {
              display: grid;
              grid-template-columns: auto minmax(0, 1fr) auto auto;
              gap: 10px;
              align-items: center;
              padding: 9px 10px;
              border: 1px solid #e5dfd7;
              border-radius: 8px;
              background: #ffffff;
            }

            .assign-current-name {
              min-width: 0;
            }

            .assign-current-name strong,
            .assign-current-name span {
              display: block;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }

            .assign-current-name span,
            .assign-current-date {
              color: #777777;
              font-size: 12px;
            }

            .assign-remove {
              border: 0;
              background: transparent;
              color: #c0392b;
              cursor: pointer;
              font: inherit;
              font-weight: 800;
            }

            .assign-banner {
              padding: 10px 12px;
              border-radius: 8px;
              font-weight: 700;
            }

            .assign-banner.success {
              border: 1px solid #bfe3c6;
              background: #edf8ef;
              color: #1b6b3a;
            }

            .assign-banner.error {
              border: 1px solid #efc1bb;
              background: #fff0ee;
              color: #c0392b;
            }

            .assign-footer {
              display: flex;
              justify-content: space-between;
              gap: 12px;
              align-items: center;
              padding: 14px 22px;
              border-top: 1px solid #ece8e2;
              background: #ffffff;
            }

            .assign-footer-actions {
              display: flex;
              gap: 10px;
              align-items: center;
            }

            .assign-primary-button {
              border: 0;
              border-radius: 8px;
              background: #c0392b;
              color: #ffffff;
              padding: 10px 14px;
              cursor: pointer;
              font: inherit;
              font-weight: 800;
            }

            .assign-primary-button:disabled {
              opacity: 0.55;
              cursor: not-allowed;
            }

            @media (max-width: 600px) {
              .assign-modal-backdrop {
                padding: 10px;
              }

              .assign-modal {
                max-height: 94vh;
              }

              .assign-modal-header,
              .assign-modal-body,
              .assign-footer {
                padding-left: 14px;
                padding-right: 14px;
              }

              .assign-shortcuts,
              .assign-date-grid {
                grid-template-columns: 1fr;
              }

              .assign-filter-row,
              .assign-footer,
              .assign-footer-actions {
                align-items: stretch;
                flex-direction: column;
              }

              .assign-sort {
                width: 100%;
              }

              .assign-org-row,
              .assign-current-row {
                grid-template-columns: auto minmax(0, 1fr);
              }

              .assign-org-row .badge,
              .assign-current-row .assign-current-date,
              .assign-current-row .assign-remove {
                grid-column: 2;
                justify-self: start;
              }

              .assign-footer-actions .button,
              .assign-primary-button {
                width: 100%;
              }
            }
          `}
        </style>

        <div className="assign-modal-header">
          <div>
            <h2 id="assign-modal-title">Assign — {template.template_name}</h2>
            <p>Select who should fill this form and set a deadline</p>
          </div>
          <button type="button" className="assign-close" onClick={onClose} aria-label="Close assign modal">×</button>
        </div>

        <div className="assign-modal-body">
          {message ? <div className={`assign-banner ${messageType}`}>{message}</div> : null}

          <section className="assign-section">
            <div className="assign-section-title">Quick Shortcuts</div>
            <div className="assign-shortcuts">
              <button type="button" className={`assign-shortcut-card ${activeShortcut === 'all-zones' ? 'active' : ''}`} onClick={() => handleShortcut('all-zones')}>
                <span className="assign-shortcut-icon" aria-hidden="true">🗺</span>
                <strong>All Zones</strong>
                <span>Assign to all zonal railways</span>
              </button>
              <button type="button" className={`assign-shortcut-card ${activeShortcut === 'all-workshops' ? 'active' : ''}`} onClick={() => handleShortcut('all-workshops')}>
                <span className="assign-shortcut-icon" aria-hidden="true">🏭</span>
                <strong>All Workshops</strong>
                <span>Assign to every workshop across India</span>
              </button>
              <button type="button" className={`assign-shortcut-card ${activeShortcut === 'by-zone' ? 'active' : ''}`} onClick={() => handleShortcut('by-zone')}>
                <span className="assign-shortcut-icon" aria-hidden="true">📍</span>
                <strong>By Zone</strong>
                <span>Pick one zone and assign all its workshops</span>
              </button>
            </div>
            {activeShortcut === 'by-zone' ? (
              <div className="assign-zone-picker">
                <label htmlFor="assign-zone-shortcut">
                  Zone
                  <select id="assign-zone-shortcut" value={selectedZoneId} onChange={(event) => handleZoneShortcutChange(event.target.value)}>
                    <option value="">Select a zone</option>
                    {zones.map((zone) => (
                      <option key={zone.org_id} value={zone.org_id}>{zone.org_desc} ({zone.org_code})</option>
                    ))}
                  </select>
                </label>
              </div>
            ) : null}
          </section>

          <section className="assign-section">
            <div className="assign-section-title">Deadline</div>
            <div className="assign-date-grid">
              <label htmlFor="assign-valid-from">
                Start Date (optional)
                <input id="assign-valid-from" type="date" value={validFrom} onChange={(event) => setValidFrom(event.target.value)} />
              </label>
              <label htmlFor="assign-valid-to">
                Deadline ✱ (required)
                <input id="assign-valid-to" type="date" value={validTo} onChange={(event) => setValidTo(event.target.value)} />
              </label>
            </div>
            {hasDeadlineError ? (
              <div className="assign-warning">{!validTo ? 'Deadline is required.' : 'Deadline cannot be in the past.'}</div>
            ) : null}
          </section>

          <section className="assign-section">
            <div className="assign-section-title">Custom Selection</div>
            <div className="assign-toolbar">
              <div className="assign-search-row">
                <span aria-hidden="true">⌕</span>
                <input value={search} placeholder="Search zones, workshops, state, district, or code" onChange={(event) => setSearch(event.target.value)} />
              </div>
              <div className="assign-filter-row">
                <div className="assign-pills" role="group" aria-label="Filter organisations">
                  {FILTERS.map((item) => (
                    <button key={item} type="button" className={`assign-pill ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)}>
                      {item}
                    </button>
                  ))}
                </div>
                <select className="assign-sort" value={sortBy} onChange={(event) => setSortBy(event.target.value)} aria-label="Sort organisations">
                  <option value="code">A–Z Code</option>
                  <option value="name">A–Z Name</option>
                  <option value="state">By State</option>
                  <option value="zone">By Zone</option>
                </select>
              </div>
            </div>

            <div className="assign-results">
              {groupedByZone.map(({ zone, rows }) => {
                const isCollapsed = collapsedZones[zone.org_id];
                return (
                  <div key={zone.org_id} className="assign-zone-group">
                    <div className="assign-zone-header">
                      <button type="button" className="assign-zone-header-main" onClick={() => toggleZoneCollapse(zone.org_id)}>
                        <span>{isCollapsed ? '▶' : '▼'}</span>
                        <span>{zone.org_desc} ({zone.org_code})</span>
                      </button>
                      <button type="button" className="assign-zone-select" onClick={() => selectAllInZone(zone.org_id)}>
                        Select all in {zone.org_code}
                      </button>
                    </div>
                    {!isCollapsed ? (
                      <div className="assign-zone-rows">
                        {rows.map((org) => renderOrgRow(org))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {ungroupedRows.map((org) => renderOrgRow(org))}
              {groupedByZone.length === 0 && ungroupedRows.length === 0 ? (
                <div className="assign-muted">No organisations match the current search.</div>
              ) : null}
            </div>
          </section>

          <section className="assign-section">
            <div className="assign-section-title">Currently Assigned</div>
            <div className="assign-current-list">
              {activeTargets.length === 0 ? (
                <div className="assign-muted">No units assigned yet.</div>
              ) : (
                activeTargets.map((target) => (
                  <div key={target.target_id} className="assign-current-row">
                    <Badge label={target.org_code} tone="default" />
                    <div className="assign-current-name">
                      <strong>{target.org_desc || target.org_code}</strong>
                      <span>{target.org_type || 'Organisation'}</span>
                    </div>
                    <span className="assign-current-date">{formatDate(target.valid_from)} to {formatDate(target.valid_to)}</span>
                    <button type="button" className="assign-remove" onClick={() => handleRemove(target.target_id)}>Remove</button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <div className="assign-footer">
          <span className="assign-footer-note">{selectedIds.length} organisations selected</span>
          <div className="assign-footer-actions">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <button type="button" className="assign-primary-button" disabled={selectedIds.length === 0 || hasDeadlineError || saving} onClick={handleAssign}>
              {saving ? 'Assigning...' : `Assign to ${selectedIds.length} organisations`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TemplateAssignModal;
