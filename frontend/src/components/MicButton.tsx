import { MicIcon, SpeakerIcon } from "./icons";
import { useT } from "../i18n";

export type VoiceStatus = "idle" | "speaking" | "listening";

interface Props {
  status: VoiceStatus;
  disabled?: boolean;
  size?: "lg" | "sm";
  onClick: () => void;
}

export function MicButton({ status, disabled, size = "lg", onClick }: Props) {
  const { t } = useT();
  const big = size === "lg";
  const label = status === "listening" ? t.ui.listening : status === "speaking" ? t.ui.speaking : t.ui.tapToSpeak;
  const color =
    status === "listening"
      ? "bg-red-600 text-red-600"
      : status === "speaking"
        ? "bg-brand-700 text-brand-700"
        : "bg-brand-900 text-brand-900";

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={[
          "relative flex items-center justify-center rounded-full shadow-lg transition-transform active:scale-95 disabled:opacity-40",
          big ? "h-20 w-20" : "h-12 w-12",
          color,
          status === "listening" ? "pulse-ring" : "",
        ].join(" ")}
      >
        <span className="relative z-10 text-white">
          {status === "speaking" ? (
            <SpeakerIcon className={big ? "h-9 w-9" : "h-6 w-6"} />
          ) : (
            <MicIcon className={big ? "h-9 w-9" : "h-6 w-6"} />
          )}
        </span>
      </button>
      {big && <span className="text-base font-medium text-slate-800">{label}</span>}
    </div>
  );
}
