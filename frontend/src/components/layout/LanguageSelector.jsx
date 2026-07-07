import { useLanguage } from '../../contexts/LanguageContext.jsx';

function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label className="language-selector">
      <span className="language-label">{t('language.label')}:</span>
      <select value={language} onChange={(event) => setLanguage(event.target.value)}>
        <option value="en">{t('language.english')}</option>
        <option value="hi">{t('language.hindi')}</option>
      </select>
    </label>
  );
}

export default LanguageSelector;
