import { useEffect, useRef, useState } from "react";
import { Check, Circle } from "lucide-react";

const DURATION = 2400;
const phases = ["Jouw antwoorden meenemen", "Passende technologieën en labs combineren", "Je persoonlijke route klaarzetten"];

/** Korte visuele overgang, geen percentage van een externe berekening. */
export function RouteLoading({ onComplete }: { onComplete: () => void }) {
  const [progress, setProgress] = useState(0);
  const complete = useRef(onComplete);
  complete.current = onComplete;

  useEffect(() => {
    const started = Date.now();
    const ticker = window.setInterval(() => setProgress(Math.min(100, Math.round((Date.now() - started) / DURATION * 100))), 40);
    const done = window.setTimeout(() => {
      window.clearInterval(ticker);
      setProgress(100);
      complete.current();
    }, DURATION);
    return () => {
      window.clearInterval(ticker);
      window.clearTimeout(done);
    };
  }, []);

  const active = Math.min(phases.length - 1, Math.floor(progress / (100 / phases.length)));

  return (
    <main className="grid min-h-screen place-items-center bg-primary px-6 py-12 text-primary-foreground" aria-busy="true">
      <section className="w-full max-w-lg text-center">
        <p className="font-display text-sm font-bold uppercase tracking-widest text-ix-yellow">iXplore · jouw volgende stap</p>
        <h1 className="mt-4 text-3xl font-bold sm:text-4xl" tabIndex={-1} ref={(node) => node?.focus()}>Je persoonlijke route krijgt vorm</h1>
        <p className="mt-4 text-primary-foreground/85">Een momentje, we zetten je ontdekkingsroute klaar.</p>
        <div className="my-8 font-display text-8xl font-semibold tracking-tighter text-ix-yellow sm:text-9xl" aria-hidden="true">{progress}<span className="ml-1 text-3xl">%</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-primary-foreground/15" aria-hidden="true">
          <div className="h-full rounded-full bg-ix-yellow transition-[width] duration-100 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
        </div>
        <ol className="mt-8 space-y-4 text-left">
          {phases.map((text, index) => (
            <li key={text} className={`flex items-center gap-3 ${index <= active ? "text-primary-foreground" : "text-primary-foreground/60"}`} aria-current={index === active ? "step" : undefined}>
              {index < active ? <Check className="h-5 w-5 shrink-0 text-ix-yellow" aria-hidden /> : <Circle className={`h-5 w-5 shrink-0 ${index === active ? "fill-ix-yellow text-ix-yellow" : ""}`} aria-hidden />}
              <span className={index === active ? "font-semibold" : ""}>{text}</span>
            </li>
          ))}
        </ol>
        <p className="sr-only" role="status" aria-live="polite">{phases[active]}</p>
      </section>
    </main>
  );
}