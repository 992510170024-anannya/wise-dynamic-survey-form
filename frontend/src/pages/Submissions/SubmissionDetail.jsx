import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout.jsx';
import PageHeader from '../../components/layout/PageHeader.jsx';
import Badge from '../../components/shared/Badge.jsx';
import Button from '../../components/shared/Button.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useLanguage } from '../../contexts/LanguageContext.jsx';
import { useRole } from '../../hooks/useRole.js';

/**
 * Returns a badge tone for submission statuses.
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
 * Displays a submitted form and allows review remarks.
 * @returns {JSX.Element}
 */
function SubmissionDetail() {
  const { api } = useAuth();
  const { t } = useLanguage();
  const { isWS } = useRole();
  const { id } = useParams();
  const [submission, setSubmission] = useState(null);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    api.get(`/api/submissions/${id}`).then((response) => {
      setSubmission(response.data.submission);
      setRemarks(response.data.submission.remarks || '');
    });
  }, [api, id]);

  return (
    <AppLayout>
      <PageHeader title={submission?.template_name || t('submissionDetail.title')} subtitle={t('submissionDetail.subtitle')} />
      {submission ? (
        <>
          <div className="card">
            <div className="card-heading">
              <div>
                  <h3>{t('submissionDetail.overviewTitle')}</h3>
                  <p>{t('submissionDetail.overviewMessage')}</p>
              </div>
              <div className="hero-badges">
                <Badge label={submission.status} tone={getSubmissionTone(submission.status)} />
                <Badge label={`${submission.period_month}/${submission.period_year}`} tone="default" />
              </div>
            </div>
            <div className="detail-list">
              <div className="detail-item"><span>{t('submissionDetail.workshop')}</span><strong>{submission.org_code}</strong></div>
              <div className="detail-item"><span>{t('submissionDetail.template')}</span><strong>{submission.template_name}</strong></div>
              <div className="detail-item"><span>{t('submissionDetail.submittedAt')}</span><strong>{submission.submitted_at ? new Date(submission.submitted_at).toLocaleString() : t('submissionDetail.notAvailable')}</strong></div>
              <div className="detail-item"><span>{t('submissionDetail.reviewedAt')}</span><strong>{submission.reviewed_at ? new Date(submission.reviewed_at).toLocaleString() : t('submissionDetail.pendingReview')}</strong></div>
            </div>
          </div>
          <div className="detail-grid">
            <div className="card">
              <div className="card-heading">
                <div>
                  <h3>{t('submissionDetail.reviewValuesTitle')}</h3>
                  <p>{t('ui.allCapturedAnswers')}</p>
                </div>
              </div>
              <div className="field-definition-list">
                {submission.values.map((value) => (
                  <div key={value.value_id} className="field-card rail-field-card">
                    <strong>{value.field_label}</strong>
                    <p>{value.response_value || '-'}</p>
                  </div>
                ))}
                {submission.multi_values.map((value) => (
                  <div key={value.multi_value_id} className="field-card rail-field-card">
                    <strong>{value.field_label}</strong>
                    <p>{value.option_label}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-heading">
                <div>
                  <h3>{isWS ? t('submissionDetail.reviewRemarksTitleWS') : t('submissionDetail.reviewDeskTitle')}</h3>
                  <p>{isWS ? t('submissionDetail.reviewRemarksMessage') : t('submissionDetail.reviewDeskMessage')}</p>
                </div>
              </div>
              <textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} disabled={isWS} />
              {!isWS ? (
                <Button
                  onClick={async () => {
                    const response = await api.put(`/api/submissions/${id}/review`, { remarks });
                    setSubmission(response.data.submission);
                  }}
                >
                  {t('submissionDetail.markReviewed')}
                </Button>
              ) : null}
            </div>
          </div>
        </>
      ) : null}
    </AppLayout>
  );
}

export default SubmissionDetail;
