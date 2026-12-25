import type { ButtonHTMLAttributes } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: "play" | "pause" | "sound" | "muted";
};

/** Eén huisstijl voor luisteren en geluid aan/uit. */
export function AudioButton({ icon, children, className = "", ...props }: Props) {
  const Icon = { play: Play, pause: Pause, sound: Volume2, muted: VolumeX }[icon];
  return (
    <button type="button" title={props["aria-label"]} {...props}
      className={`pointer-events-auto inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full border-2 border-primary bg-primary text-primary-foreground shadow-soft transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40 ${children ? "px-5 py-3 font-semibold" : "p-2"} ${className}`}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />{children}
    </button>
  );
}