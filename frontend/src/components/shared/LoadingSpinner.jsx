import { useLanguage } from '../../contexts/LanguageContext.jsx';

/**
 * Renders the railway-themed loading spinner.
 * @returns {JSX.Element}
 */
function LoadingSpinner() {
  const { t } = useLanguage();

  return (
    <div className="loading-spinner" role="status" aria-live="polite" aria-label={t('ui.loading')}>
      <div className="loading-wheel" />
      <span>{t('ui.loading')}</span>
    </div>
  );
}

export default LoadingSpinner;
