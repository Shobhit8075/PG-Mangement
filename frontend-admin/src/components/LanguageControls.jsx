import { useLanguage } from '../context/languageStore';
import ThemedDropdown from './ThemedDropdown';

export const LanguageSwitcher = ({ compact = false, className = '', selectClassName = '' }) => {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label className={`flex items-center gap-2 text-sm font-semibold text-slate-700 ${compact ? '' : 'w-full'} ${className}`}>
      {!compact && <span>{t('Language')}</span>}
      <ThemedDropdown
        aria-label={t('Language')}
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        className="flex-1"
        size="lg"
        buttonClassName={`${selectClassName} bg-white`}
      >
        <option value="en">English</option>
        <option value="hinglish">Hinglish</option>
        <option value="hi">हिन्दी</option>
      </ThemedDropdown>
    </label>
  );
};
