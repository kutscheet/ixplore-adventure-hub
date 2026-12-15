import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { emptyAnswers, type Answers } from "@/lib/experience";
import { cardTiltProps } from "@/lib/card-tilt";

const DURATION = 2400;

/** Korte visuele overgang, geen percentage van een externe berekening. */
export function RouteLoading({ onComplete, answers = emptyAnswers }: { onComplete: () => void; answers?: Answers }) {
  const phases = [
    answers.company.trim() ? `Profiel van ${answers.company.trim()} analyseren` : "Jouw bedrijfsprofiel analyseren",
    answers.products.trim() ? `Kijken wat past bij “${answers.products.trim()}”` : "Kijken wat past bij jouw werkzaamheden",
    answers.challenge.trim() ? `Oplossingen zoeken voor “${answers.challenge.trim()}”` : "Passende oplossingen zoeken",
    "Technologieën matchen met onze labs",
    "Jouw persoonlijke route samenstellen",
  ];
  const [progress, setProgress] = useState(0);
  const complete = useRef(onComplete);
  complete.current = onComplete;
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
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
    <main className="ixo-lane relative isolate grid flex-1 place-items-center overflow-hidden bg-ix-purple-deep px-6 py-[clamp(1.5rem,6vh,3rem)] text-primary-foreground [--ixo-lane-max:64rem]" aria-busy="true">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full border-[22px] border-dashed border-ix-yellow/25" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-28 h-80 w-80 rounded-full bg-ix-cyan/15 blur-3xl" />
      <section {...cardTiltProps} className="ix-tilt-card relative grid w-full max-w-5xl items-center gap-8 rounded-3xl border border-primary-foreground/10 bg-primary-foreground/[0.06] p-6 shadow-2xl sm:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] sm:gap-12 sm:p-[clamp(1.5rem,5vh,3rem)]">
        <div className="ix-tilt-layer ix-tilt-high min-w-0">
          <p className="font-semibold text-ix-cyan">Even geduld…</p>
          <div className="font-display text-8xl font-bold leading-none tracking-tighter text-ix-yellow sm:text-[clamp(4.5rem,min(9vw,16vh),8rem)]" aria-hidden="true">{progress}<span className="text-4xl">%</span></div>
          <div className="mt-6 h-2 overflow-hidden rounded-full bg-primary-foreground/15" role="progressbar" aria-label="Jouw route samenstellen" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
            <div className="h-full rounded-full bg-ix-yellow transition-[width] duration-100 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div className="ix-tilt-layer min-w-0">
        <h1 className="text-3xl font-bold sm:text-4xl" tabIndex={-1} ref={heading}>We maken jouw route</h1>
        <ol className="mt-6 space-y-4 text-left">
          {phases.map((text, index) => (
            <li key={text} className={`flex items-start gap-3 ${index <= active ? "text-primary-foreground" : "text-primary-foreground/60"}`} aria-current={index === active ? "step" : undefined}>
              <span aria-hidden="true" className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${index <= active ? "border-ix-cyan text-ix-cyan" : "border-ix-cyan/40 text-ix-cyan/60"}`}>
                {index < active ? <Check className="h-4 w-4" /> : index === active ? <span className="h-3 w-3 rounded-full bg-ix-cyan" /> : index + 1}
              </span>
              <span className={`min-w-0 break-words ${index === active ? "font-semibold" : ""}`}>{text}</span>
            </li>
          ))}
        </ol>
        <p className="sr-only" role="status" aria-live="polite">{phases[active]}</p>
        </div>
      </section>
    </main>
  );
}