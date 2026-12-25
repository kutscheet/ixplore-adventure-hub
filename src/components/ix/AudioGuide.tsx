import { useEffect, useRef, useState } from "react";
import { AudioButton } from "./AudioButton";

type Status = "klaar" | "speelt" | "gepauzeerd" | "uit";

/** Audiobediening: afspelen, pauzeren, hervatten en volledig aan/uit. */
export function AudioGuide({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [status, setStatus] = useState<Status>("klaar");
  const [progress, setProgress] = useState(0);

  useEffect(() => () => ref.current?.pause(), []);

  const toggle = () => {
    const el = ref.current;
    if (!el || status === "uit") return;
    if (el.paused) void el.play().then(() => setStatus("speelt")).catch(() => undefined);
    else { el.pause(); setStatus("gepauzeerd"); }
  };
  const power = () => {
    const el = ref.current;
    if (!el) return;
    if (status === "uit") { setStatus("klaar"); return; }
    el.pause(); el.currentTime = 0; setProgress(0); setStatus("uit");
  };

  const off = status === "uit";
  const label = { klaar: "Klik om te luisteren", speelt: "", gepauzeerd: "", uit: "Audio uitgeschakeld" }[status];

  return (
    <div className={`pointer-events-auto flex w-full max-w-sm items-center gap-4 rounded-2xl border-2 bg-card p-3 pr-4 text-card-foreground shadow-soft ${status === "speelt" ? "border-secondary" : "border-primary"} ${off ? "opacity-70" : ""}`}>
      <audio ref={ref} src={src} preload="metadata"
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime / (e.currentTarget.duration || 1))}
        onEnded={() => { setStatus("klaar"); setProgress(0); }} />
      <AudioButton onClick={toggle} disabled={off} icon={status === "speelt" ? "pause" : "play"}
        aria-label={status === "speelt" ? `Pauzeer ${title}` : `Speel ${title} af`} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-bold leading-tight">{title}</p>
        {label && <p className="text-sm text-muted-foreground" aria-live="polite">{label}</p>}
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-secondary transition-all" style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <AudioButton onClick={power} icon={off ? "muted" : "sound"}
        aria-label={off ? `Zet audio ${title} aan` : `Zet audio ${title} uit`} aria-pressed={!off} />
    </div>
  );
}
