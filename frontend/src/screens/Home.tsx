import { useT, type Lang } from "../i18n";
import { CameraIcon, FormIcon, LockIcon } from "../components/icons";
import { isSttSupported } from "../voice/listen";

interface Props {
  onLangChange: (lang: Lang) => void;
  onStartSample: () => void;
}

// Conversation languages. Each label is written in its own script.
const LANGUAGES: Array<{ code: string; label: string; ready: boolean }> = [
  { code: "hi", label: "हिन्दी", ready: true },
  { code: "en", label: "English", ready: true },
  { code: "mr", label: "मराठी", ready: false },
  { code: "bn", label: "বাংলা", ready: false },
  { code: "ta", label: "தமிழ்", ready: false },
  { code: "kn", label: "ಕನ್ನಡ", ready: false },
];

export function Home({ onLangChange, onStartSample }: Props) {
  const { t, lang } = useT();
  const sttOk = isSttSupported();

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-6 px-4 py-8">
      <header className="flex flex-col items-center gap-3 text-center">
        <img src="/icon.svg" alt="" className="h-16 w-16" />
        <div>
          <h1 className="text-3xl font-bold text-brand-900">{t.ui.appName}</h1>
          <p className="text-base font-semibold text-slate-700">{t.ui.appSubtitle}</p>
        </div>
        <p className="text-lg text-slate-700">{t.ui.tagline}</p>
      </header>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="mb-2 text-base font-semibold text-slate-800">{t.ui.language}</div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.ui.language}>
          {LANGUAGES.map((l) => {
            if (!l.ready) {
              return (
                <span
                  key={l.code}
                  className="rounded-full border border-slate-200 px-3 py-1.5 text-slate-400"
                  title={t.ui.uploadSoon}
                >
                  {l.label}
                  <span className="ml-1 text-[10px]">({t.ui.comingSoonShort})</span>
                </span>
              );
            }
            const selected = l.code === lang;
            return (
              <button
                key={l.code}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onLangChange(l.code as Lang)}
                className={
                  selected
                    ? "rounded-full bg-brand-900 px-4 py-1.5 font-semibold text-white"
                    : "rounded-full border-2 border-brand-900 bg-white px-4 py-1.5 font-semibold text-brand-900 active:bg-brand-50"
                }
              >
                {selected && "✓ "}
                {l.label}
              </button>
            );
          })}
        </div>
        <div className="mt-3 text-base text-slate-700">
          {t.ui.formLanguage}: <span className="font-semibold text-slate-700">English</span>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onStartSample}
          className="flex items-center gap-4 rounded-2xl bg-brand-900 p-5 text-left text-white shadow-lg active:scale-[0.99]"
        >
          <FormIcon className="h-10 w-10 shrink-0" />
          <span>
            <span className="block text-xl font-bold">{t.ui.trySample}</span>
            <span className="block text-sm opacity-80">{t.ui.trySampleSub}</span>
          </span>
        </button>

        {/* Not available yet: greyed out, with a clear "coming soon" badge */}
        <button
          type="button"
          disabled
          aria-label={`${t.ui.uploadForm} (${t.ui.uploadSoon})`}
          className="flex cursor-not-allowed items-center gap-4 rounded-2xl border border-slate-200 bg-slate-100 p-5 text-left text-slate-400"
        >
          <CameraIcon className="h-10 w-10 shrink-0 opacity-60" />
          <span>
            <span className="mb-1.5 inline-block rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-amber-950 shadow-sm">
              ⏳ {t.ui.uploadSoon}
            </span>
            <span className="block text-xl font-bold">{t.ui.uploadForm}</span>
            <span className="block text-sm">{t.ui.uploadSoonDetail}</span>
          </span>
        </button>
      </section>

      {!sttOk && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t.ui.browserWarning}</p>
      )}

      <p className="mt-auto flex items-start gap-2 text-base text-slate-700">
        <LockIcon className="mt-0.5 h-4 w-4 shrink-0" />
        {t.ui.privacy}
      </p>
    </main>
  );
}
