import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import FieldRenderer from '../../components/forms/FieldRenderer.jsx';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Button from '../../components/shared/Button.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';

function FormFiller() {
  const { api } = useAuth();
  const { t } = useLanguage();
  const { templateId } = useParams();
  const [template, setTemplate] = useState(null);
  const [answers, setAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [periodMonth, setPeriodMonth] = useState(new Date().getMonth() + 1);
  const [periodYear, setPeriodYear] = useState(new Date().getFullYear());
  const [receipt, setReceipt] = useState('');

  useEffect(() => {
    api.get(`/api/templates/${templateId}`).then((response) => setTemplate(response.data.template));
  }, [api, templateId]);

  function validateForm() {
    const nextErrors = {};

    (template?.fields || []).forEach((field) => {
      const value = answers[field.field_id];
      const requiredMissing = field.is_required && (!value || (Array.isArray(value) && value.length === 0));
      if (requiredMissing) {
        nextErrors[field.field_id] = t('formFiller.required', { label: field.field_label });
      }

      if (field.field_type === 'number' && value !== undefined && value !== '' && Number.isNaN(Number(value))) {
        nextErrors[field.field_id] = t('formFiller.numeric', { label: field.field_label });
      }
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setReceipt('');

    if (!validateForm()) {
      return;
    }

    const values = [];
    const multiValues = [];

    (template?.fields || []).forEach((field) => {
      const value = answers[field.field_id];

      if (field.field_type === 'multi_select') {
        (value || []).forEach((selectedOption) => {
          const option = (field.options || []).find((item) => item.option_value === selectedOption);
          if (option) {
            multiValues.push({ field_id: field.field_id, option_id: option.option_id });
          }
        });
      } else {
        values.push({ field_id: field.field_id, response_value: value ?? '' });
      }
    });

    try {
      await api.post('/api/submissions', {
        template_id: Number(templateId),
        period_month: periodMonth,
        period_year: periodYear,
        values,
        multi_values: multiValues,
      });
      setReceipt(t('formFiller.success'));
      setErrors({});
    } catch (requestError) {
      setReceipt(requestError.response?.status === 409 ? t('formFiller.alreadyExists') : (requestError.response?.data?.error?.message || t('formFiller.unableSubmit')));
    }
  }

  return (
    <AppLayout>
      <PageHeader title={template?.template_name || t('formFiller.title')} subtitle={t('formFiller.subtitle')} />
      {template ? (
        <form className="card fill-form" onSubmit={handleSubmit}>
          <div className="period-row">
            <label>{t('formFiller.periodMonth')}<input type="number" min="1" max="12" value={periodMonth} onChange={(event) => setPeriodMonth(Number(event.target.value))} /></label>
            <label>{t('formFiller.periodYear')}<input type="number" min="2024" value={periodYear} onChange={(event) => setPeriodYear(Number(event.target.value))} /></label>
          </div>
          {template.fields.map((field) => (
            <div key={field.field_id} className="field-card">
              <label className="field-label">{field.field_label}{field.is_required ? <span className="required-asterisk">*</span> : null}</label>
              <FieldRenderer field={field} value={answers[field.field_id]} onChange={(value) => setAnswers((current) => ({ ...current, [field.field_id]: value }))} />
              {errors[field.field_id] ? <p className="required-asterisk">{errors[field.field_id]}</p> : null}
            </div>
          ))}
          <Button type="submit">{t('formFiller.submit')}</Button>
          {receipt ? <div className="summary-card">{receipt}</div> : null}
        </form>
      ) : null}
    </AppLayout>
  );
}

export default FormFiller;
