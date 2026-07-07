import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Button from '../../components/shared/Button.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

const INITIAL_FORM = {
  org_code: '',
  org_desc: '',
  parent_org_id: '',
  org_level: 3,
  org_type: 'WORKSHOP',
  state: '',
  district: '',
  address: '',
  pincode: '',
  num_code: '',
};

function WorkshopCreate() {
  const { api } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [zones, setZones] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/api/orgs').then((response) => {
      setZones((response.data.orgs || []).filter((org) => org.org_type === 'ZONE'));
    });
  }, [api]);

  async function createWorkshop() {
    setError('');
    setSaving(true);

    try {
      const payload = {
        ...form,
        parent_org_id: Number(form.parent_org_id),
        org_type: 'WORKSHOP',
        org_level: 3,
      };

      if (!payload.org_code.trim() || !payload.org_desc.trim() || !payload.parent_org_id) {
        throw new Error(t('ui.workshopRequired'));
      }

      await api.post('/api/orgs', payload);
      navigate('/admin/orgs', {
        replace: true,
        state: { message: t('workshopCreate.workshopCreated', { code: payload.org_code }) },
      });
    } catch (requestError) {
      setError(requestError.response?.data?.error?.message || requestError.message || t('workshopCreate.unableCreate'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout>
      <PageHeader
        title={t('workshopCreate.title')}
        subtitle={t('workshopCreate.subtitle')}
        actions={<Button variant="secondary" onClick={() => navigate('/admin/orgs')}>{t('workshopCreate.backToDirectory')}</Button>}
      />
      <div className="card template-title-card">
        <p className="card-copy">{t('workshopCreate.cardCopy')}</p>
        {error ? <div className="summary-card error-card">{error}</div> : null}
        <label>
          {t('workshopCreate.workshopCode')}
          <input value={form.org_code} onChange={(event) => setForm({ ...form, org_code: event.target.value })} />
        </label>
        <label>
          {t('workshopCreate.workshopName')}
          <input value={form.org_desc} onChange={(event) => setForm({ ...form, org_desc: event.target.value })} />
        </label>
        <label>
          {t('workshopCreate.parentZone')}
          <select value={form.parent_org_id} onChange={(event) => setForm({ ...form, parent_org_id: event.target.value })}>
            <option value="">{t('workshopCreate.selectZone')}</option>
            {zones.map((zone) => (
              <option key={zone.org_id} value={zone.org_id}>{zone.org_code} / {zone.org_desc}</option>
            ))}
          </select>
        </label>
        <div className="field-grid">
          <label>
            {t('workshopCreate.state')}
            <input value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} />
          </label>
          <label>
            {t('workshopCreate.district')}
            <input value={form.district} onChange={(event) => setForm({ ...form, district: event.target.value })} />
          </label>
        </div>
        <label>
          {t('workshopCreate.address')}
          <input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
        </label>
        <div className="field-grid">
          <label>
            {t('workshopCreate.pinCode')}
            <input value={form.pincode} onChange={(event) => setForm({ ...form, pincode: event.target.value })} />
          </label>
          <label>
            {t('workshopCreate.numericCode')}
            <input value={form.num_code} onChange={(event) => setForm({ ...form, num_code: event.target.value })} />
          </label>
        </div>
        <div className="toolbar-actions">
          <Button variant="secondary" onClick={() => navigate('/admin/orgs')}>{t('workshopCreate.cancel')}</Button>
          <Button onClick={createWorkshop} disabled={saving}>{saving ? t('ui.saving') : t('workshopCreate.saveWorkshop')}</Button>
        </div>
      </div>
    </AppLayout>
  );
}

export default WorkshopCreate;
