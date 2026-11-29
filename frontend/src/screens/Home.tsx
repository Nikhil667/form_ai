import { hi } from "../i18n/hi";
import { CameraIcon, FormIcon, LockIcon } from "../components/icons";
import { isSttSupported } from "../voice/listen";
import type { AppConfig } from "../api/client";

interface Props {
  config: AppConfig | null;
  onStartSample: () => void;
}

const LANGUAGES = [
  { code: "hi", label: "हिन्दी", ready: true },
  { code: "mr", label: "मराठी", ready: false },
  { code: "bn", label: "বাংলা", ready: false },
  { code: "ta", label: "தமிழ்", ready: false },
  { code: "kn", label: "ಕನ್ನಡ", ready: false },
];

export function Home({ config, onStartSample }: Props) {
  const sttOk = isSttSupported();

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-6 px-4 py-8">
      <header className="flex flex-col items-center gap-3 text-center">
        <img src="/icon.svg" alt="" className="h-16 w-16" />
        <div>
          <h1 className="text-3xl font-bold text-brand-900">
            {hi.ui.appName} <span className="font-normal text-slate-300">·</span> {hi.ui.appNameHi}
          </h1>
          <p className="text-sm font-semibold text-slate-500">{hi.ui.appSubtitle}</p>
        </div>
        <p className="text-lg text-slate-700">{hi.ui.tagline}</p>
      </header>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="mb-2 text-sm font-semibold text-slate-600">{hi.ui.language}</div>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <span
              key={l.code}
              className={
                l.ready
                  ? "rounded-full bg-brand-900 px-4 py-1.5 font-semibold text-white"
                  : "rounded-full border border-slate-200 px-3 py-1.5 text-slate-400"
              }
              title={l.ready ? undefined : hi.ui.uploadSoon}
            >
              {l.label}
              {!l.ready && <span className="ml-1 text-[10px]">({hi.ui.uploadSoon})</span>}
            </span>
          ))}
        </div>
        <div className="mt-3 text-sm text-slate-500">
          {hi.ui.formLanguage}: <span className="font-semibold text-slate-700">English</span>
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
            <span className="block text-xl font-bold">{hi.ui.trySample}</span>
            <span className="block text-sm opacity-80">{hi.ui.trySampleSub}</span>
          </span>
        </button>

        <button
          type="button"
          disabled
          className="flex items-center gap-4 rounded-2xl border-2 border-dashed border-slate-300 bg-white p-5 text-left text-slate-500"
        >
          <CameraIcon className="h-10 w-10 shrink-0" />
          <span>
            <span className="block text-xl font-bold">{hi.ui.uploadForm}</span>
            <span className="block text-sm">
              {config && !config.aiEnabled ? hi.ui.aiKeyMissing : hi.ui.uploadSoon}
            </span>
          </span>
        </button>
      </section>

      {!sttOk && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{hi.ui.browserWarning}</p>
      )}

      <p className="mt-auto flex items-start gap-2 text-sm text-slate-500">
        <LockIcon className="mt-0.5 h-4 w-4 shrink-0" />
        {hi.ui.privacy}
      </p>
    </main>
  );
}
