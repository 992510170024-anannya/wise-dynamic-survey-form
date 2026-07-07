import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { useRole } from '../../hooks/useRole.js';

/**
 * Returns a badge tone for template status.
 * @param {string} status Template status.
 * @returns {'success' | 'warning' | 'danger' | 'default'}
 */
function getTemplateTone(status) {
  if (status === 'PUBLISHED') {
    return 'success';
  }

  if (status === 'DRAFT') {
    return 'warning';
  }

  if (status === 'CLOSED') {
    return 'danger';
  }

  return 'default';
}

/**
 * Displays a template with its fields and targets.
 * @returns {JSX.Element}
 */
function TemplateDetail() {
  const { api } = useAuth();
  const { t } = useLanguage();
  const { isWS } = useRole();
  const { id } = useParams();
  const [template, setTemplate] = useState(null);

  useEffect(() => {
    api.get(`/api/templates/${id}`).then((response) => setTemplate(response.data.template));
  }, [api, id]);

  return (
    <AppLayout>
      <PageHeader
        title={template?.template_name || t('templateDetail.title')}
        subtitle={template?.description || t('templateDetail.subtitle')}
        actions={!isWS && template ? <Link to={`/templates/${template.template_id}/edit`}><Button>{t('templateDetail.editTemplate')}</Button></Link> : null}
      />
      {template ? (
        <>
          <div className="card">
            <div className="card-heading">
              <div>
                <h3>{t('templateDetail.overviewTitle')}</h3>
                <p>{t('templateDetail.overviewMessage')}</p>
              </div>
              <div className="hero-badges">
                <Badge label={template.status} tone={getTemplateTone(template.status)} />
                <Badge label={`${t('ui.version')} ${template.version}`} tone="default" />
              </div>
            </div>
            <div className="detail-list">
              <div className="detail-item"><span>{t('templateDetail.templateName')}</span><strong>{template.template_name}</strong></div>
              <div className="detail-item"><span>{t('templateDetail.description')}</span><strong>{template.description || t('templateDetail.noDescription')}</strong></div>
              <div className="detail-item"><span>{t('templateDetail.fieldsLabel')}</span><strong>{template.fields.length}</strong></div>
              <div className="detail-item"><span>{t('templateDetail.assignedWorkshops')}</span><strong>{(template.targets || []).length}</strong></div>
            </div>
          </div>
          <div className="detail-grid">
            <div className="card">
              <div className="card-heading">
                <div>
                  <h3>{t('templateDetail.formDefinitionTitle')}</h3>
                  <p>{t('templateDetail.formDefinitionMessage')}</p>
                </div>
              </div>
              <div className="field-definition-list">
                {template.fields.map((field) => (
                  <div key={field.field_id} className="field-card rail-field-card">
                    <div className="field-card-topline">
                      <strong>{field.field_label}</strong>
                      <Badge label={field.field_type} tone="default" />
                    </div>
                    <p className="mono">{field.field_key}</p>
                    <p>{field.help_text || t('templateDetail.noHelpText')}</p>
                    <div className="field-card-meta">
                      <span>{t('templateDetail.defaultLabel')}: {field.default_value || t('ui.none')}</span>
                      <span>{field.is_required ? t('templateDetail.requiredLabel') : t('templateDetail.optionalLabel')}</span>
                    </div>
                    {field.validation_rules ? <p className="field-card-rules">{t('ui.rules')}: {JSON.stringify(field.validation_rules)}</p> : null}
                    {(field.options || []).length > 0 ? (
                      <div className="option-badges">
                        {field.options.map((option) => <Badge key={option.option_id || option.option_value} label={option.option_label} tone="warning" />)}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-heading">
                <div>
                  <h3>{t('templateDetail.assignedWorkshopsTitle')}</h3>
                  <p>{t('templateDetail.assignedWorkshopsMessage')}</p>
                </div>
              </div>
              <div className="workshop-directory compact">
                {(template.targets || []).map((target) => (
                  <div key={target.target_id} className="directory-card">
                    <div className="directory-topline">
                      <strong>{target.org_code}</strong>
                      <Badge label={t('templateDetail.activeLabel')} tone="success" />
                    </div>
                    <p>{target.org_desc || t('templateDetail.workshopTarget')}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </AppLayout>
  );
}

export default TemplateDetail;
