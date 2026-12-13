import { useLanguage } from '../context/languageStore';

export const LanguageSwitcher = ({ compact = false }) => {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label className={`flex items-center gap-2 text-sm font-semibold text-slate-700 ${compact ? '' : 'w-full'}`}>
      {!compact && <span>{t('Language')}</span>}
      <select
        aria-label={t('Language')}
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
      >
        <option value="en">English</option>
        <option value="hinglish">Hinglish</option>
        <option value="hi">हिन्दी</option>
      </select>
    </label>
  );
};

export const EasyReadToggle = () => {
  const { easyRead, setEasyRead, t } = useLanguage();

  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
      <span>{t('Easy Read')}</span>
      <input
        type="checkbox"
        checked={easyRead}
        onChange={(event) => setEasyRead(event.target.checked)}
        aria-label={easyRead ? t('Disable Easy Read') : t('Enable Easy Read')}
        className="h-5 w-5 accent-indigo-600"
      />
    </label>
  );
};
