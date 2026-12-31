import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { AudioButton } from "@/components/ix/AudioButton";
import { hotspotIcon, labIcons, technologyIcons } from "@/lib/experience-icons";
import {
  type Answers, type LabId, type TechId, emptyAnswers, techs, labs,
  buildRoute, sectorNoun,
} from "@/lib/experience";
import { Viewer360 } from "@/components/ix/Viewer360";
import logo from "@/assets/ixplore-logo.png.asset.json";
import etalageSky from "@/assets/ixperium-etalage-sky.jpg.asset.json";
import type { Lab } from "@/lib/experience";
import { AudioGuide } from "@/components/ix/AudioGuide";
import tourBegin from "@/assets/ixperium-tour-begin.mp3.asset.json";
import techPlaceholder from "@/assets/tech-placeholder.jpg.asset.json";
import ushapeAudio from "@/assets/ushape-tour.mp3.asset.json";
import { IxoGuide } from "@/components/ix/IxoGuide";
import { RouteLoading } from "@/components/ix/RouteLoading";
import { cardTiltProps } from "@/lib/card-tilt";
import { useEnterToNext } from "@/lib/enter-next";
import { IXO_CLOSING, IXO_INTRODUCTION, IXO_QUESTIONS, IXO_ROUTE, IXO_TOUR_START, stepDialogue } from "@/lib/ixo-dialogue";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "iXplore – Jouw persoonlijke 360° innovatiereis | iXperium" },
      { name: "description", content: "Ontdek niet alleen wat iXperium heeft, maar vooral wat jij ermee kunt doen. Een gepersonaliseerde 360° tour langs robotica, XR, 3D-printen en AI." },
      { property: "og:title", content: "iXplore – Jouw persoonlijke 360° innovatiereis" },
      { property: "og:description", content: "Ontdek wat robotica, VR/AR, 3D-printen en AI voor jouw bedrijf kunnen betekenen." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Experience,
});

const STEPS = ["welkom", "gids", "activiteit", "producten", "uitdaging", "technologie", "route", "tour", "samenwerking"] as const;
type Step = (typeof STEPS)[number];
const LABELS: Record<Step, string> = {
  welkom: "Welkom", gids: "iXo", activiteit: "Bedrijf", producten: "Werkzaamheden", uitdaging: "Uitdagingen",
  technologie: "Technologieën", route: "Jouw route", tour: "360° tour", samenwerking: "Samenwerken",
};

interface State {
  step: Step;
  answers: Answers;
  lab: LabId;
  visited: string[];
  saved: string[];
  voiceEnabled: boolean;
  guideEnabled: boolean;
}
const initial: State = { step: "welkom", answers: emptyAnswers, lab: "robotics", visited: [], saved: [], voiceEnabled: false, guideEnabled: true };
const KEY = "ixplore-state-v1";

function Experience() {
  const [s, setS] = useState<State>(initial);
  const [loaded, setLoaded] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  useEffect(() => {
    try { const raw = sessionStorage.getItem(KEY); if (raw) setS({ ...initial, ...JSON.parse(raw) }); } catch { /* ignore */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) sessionStorage.setItem(KEY, JSON.stringify(s)); }, [s, loaded]);

  const set = (p: Partial<State>) => setS((o) => ({ ...o, ...p }));
  const setA = (p: Partial<Answers>) => setS((o) => ({ ...o, answers: { ...o.answers, ...p } }));
  const idx = STEPS.indexOf(s.step);
  const go = (step: Step) => {
    if (s.step === "technologie" && step === "route") setRouteLoading(true);
    else set({ step });
    window.scrollTo({ top: 0 });
  };
  const next = () => go(STEPS[Math.min(idx + 1, STEPS.length - 1)]!);
  const back = () => go(STEPS[Math.max(idx - 1, 0)]!);
  const restart = () => { sessionStorage.removeItem(KEY); setS(initial); };

  // Enter duwt door naar de volgende stap, net als klikken op "Volgende".
  const canAdvance =
    !routeLoading &&
    (s.step === "gids" ||
      s.step === "technologie" ||
      (s.step === "activiteit" && !!s.answers.company.trim()) ||
      (s.step === "producten" && s.answers.products.trim().length > 1) ||
      (s.step === "uitdaging" && s.answers.challenge.trim().length > 1));
  useEnterToNext(next, canAdvance);

  if (s.step === "welkom") return <Welcome onStart={next} onTour={() => go("tour")} />;

  const dialogue = !s.guideEnabled ? null : routeLoading ? "We maken jouw route." : s.step === "tour" || s.step === "gids" ? null : s.step === "samenwerking" ? IXO_CLOSING : stepDialogue(s.step, s.answers);

  return (
    <div className={`flex min-h-dvh flex-col ${s.step === "tour" && !routeLoading ? "h-dvh" : ""} ${routeLoading ? "bg-ix-purple-deep" : "bg-background text-foreground"}`}>
      <Header idx={idx} step={s.step} onJump={(st) => !routeLoading && (STEPS.indexOf(st) <= idx || s.answers.company) ? go(st) : null} onRestart={() => { setRouteLoading(false); restart(); }} />
      {dialogue && <IxoGuide message={dialogue} showBubble={!routeLoading} voiceEnabled={s.voiceEnabled} onVoiceEnabledChange={(voiceEnabled) => set({ voiceEnabled })} />}
      {routeLoading ? <RouteLoading answers={s.answers} onComplete={() => { setRouteLoading(false); set({ step: "route" }); }} /> : <>
      {s.step === "gids" && (
        <GuideSetup guideEnabled={s.guideEnabled} voiceEnabled={s.voiceEnabled}
          onGuideEnabledChange={(guideEnabled) => set(guideEnabled ? { guideEnabled } : { guideEnabled, voiceEnabled: false })}
          onVoiceEnabledChange={(voiceEnabled) => set({ voiceEnabled })} onBack={back} onNext={next} />
      )}
      {s.step === "activiteit" && (
        <QuestionShell n={1} title={IXO_QUESTIONS.company} sub="Zo maken we de rondleiding persoonlijk voor jullie bedrijf." onBack={back} onNext={next} canNext={canAdvance}>
          <input aria-label="Bedrijfsnaam" autoFocus className="w-full rounded-2xl border-2 border-primary bg-card px-5 py-4 text-lg outline-none focus:ring-4 focus:ring-ring" value={s.answers.company} onChange={(e) => setA({ company: e.target.value })} />
        </QuestionShell>
      )}
      {s.step === "producten" && (
        <QuestionShell n={2} title={IXO_QUESTIONS.products} sub="Vertel kort over jullie producten en de werkzaamheden die daarbij horen." onBack={back} onNext={next} canNext={canAdvance}>
          <input aria-label="Producten" className="w-full rounded-2xl border-2 border-primary bg-card px-5 py-4 text-lg outline-none focus:ring-4 focus:ring-ring" value={s.answers.products} onChange={(e) => setA({ products: e.target.value })} />
        </QuestionShell>
      )}
      {s.step === "uitdaging" && (
        <QuestionShell n={3} title={IXO_QUESTIONS.challenge} sub="Jullie antwoord helpt iXo om relevante technologieën en labs te selecteren." onBack={back} onNext={next} canNext={canAdvance}>
          <input className="w-full rounded-2xl border-2 border-primary bg-card px-5 py-4 text-lg outline-none focus:ring-4 focus:ring-ring" aria-label="Uitdaging of kans" value={s.answers.challenge} onChange={(e) => setA({ challenge: e.target.value })} />
        </QuestionShell>
      )}
      {s.step === "technologie" && (
        <QuestionShell n={4} title={IXO_QUESTIONS.technology} sub="Beantwoord elke technologie met Ja of Nee. Je kunt ook eerder doorgaan of deze stap overslaan." onBack={back} onNext={next} canNext={canAdvance} nextLabel={s.answers.techs.length ? "Maak mijn route" : "Overslaan"}>
          <TechnologyPlanets chosen={s.answers.techs} onChange={(selected) => setA({ techs: selected })} onDone={next} />
        </QuestionShell>
      )}
      {s.step === "route" && <RouteStep answers={s.answers} onBack={back} onStart={(lab) => { set({ lab }); next(); }} />}
      {s.step === "tour" && (
        <Tour state={s} setLab={(lab) => set({ lab })}
          onVisit={(k) => setS((o) => (o.visited.includes(k) ? o : { ...o, visited: [...o.visited, k] }))}
          onSave={(k) => setS((o) => ({ ...o, saved: o.saved.includes(k) ? o.saved.filter((x) => x !== k) : [...o.saved, k] }))}
          guideEnabled={s.guideEnabled} voiceEnabled={s.voiceEnabled} onVoiceEnabledChange={(voiceEnabled) => set({ voiceEnabled })}
          onFinish={next} />
      )}
      {s.step === "samenwerking" && <Collaborate state={s} onBack={back} onRestart={restart} />}
      </>}
    </div>
  );
}

/* ---------- Welcome ---------- */
const WELCOME_QUOTES = [
  { lead: "Ontdek niet alleen wat iXperium heeft,", accent: "maar wat jij ermee kunt doen." },
  { lead: "Technologie wordt pas waardevol", accent: "als jij er je voordeel mee doet." },
  { lead: "Van nieuwsgierig naar concreet:", accent: "ontdek wat werkt voor jouw bedrijf." },
  { lead: "Kijk verder dan de techniek.", accent: "Zie de mogelijkheden voor morgen." },
  { lead: "Jouw uitdaging is het begin.", accent: "Innovatie helpt je verder." },
];

export function Welcome({ onStart, onTour }: { onStart: () => void; onTour: () => void }) {
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [rotateQuotes, setRotateQuotes] = useState(false);
  const quote = WELCOME_QUOTES[quoteIndex % WELCOME_QUOTES.length] ?? WELCOME_QUOTES[0]!;
  const previousQuote = WELCOME_QUOTES[(quoteIndex + WELCOME_QUOTES.length - 1) % WELCOME_QUOTES.length]!;

  useEffect(() => {
    setRotateQuotes(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!rotateQuotes) return;
    const timer = window.setInterval(() => setQuoteIndex((index) => index + 1), 15000);
    return () => window.clearInterval(timer);
  }, [rotateQuotes]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-primary text-primary-foreground">
      <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-ix-yellow animate-float" />
      <div className="absolute -bottom-32 -left-20 h-[28rem] w-[28rem] rounded-full bg-ix-cyan" />
      <div className="absolute bottom-24 right-[18%] h-40 w-40 rotate-12 rounded-[2.5rem] bg-ix-pink animate-float [animation-delay:1.5s]" />
      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 py-[clamp(1rem,4vh,2rem)]">
        <Logo className="h-10 self-start sm:h-12" />
        <div className="max-w-3xl animate-rise py-[clamp(1rem,6vh,4rem)]">
          <p className="mb-4 inline-block rounded-full bg-ix-yellow px-4 py-1 font-display text-ix-purple-deep">iXplore · 360° innovatiereis</p>
          <div className="welcome-cube-scene text-[clamp(2rem,5.3vw,3rem)] font-bold leading-[0.95] md:text-[clamp(2.5rem,min(6.6vw,9.5vh),6rem)]">
            <div key={quoteIndex} className={`welcome-cube ${quoteIndex === 0 ? "welcome-cube-first" : ""}`}>
              <h1 className="welcome-cube-face welcome-cube-front">
                <span>{quote.lead}<span className="mt-2 block text-ix-yellow">{quote.accent}</span></span>
              </h1>
              <div aria-hidden="true" className="welcome-cube-face welcome-cube-top">
                <span>{previousQuote.lead}<span className="mt-2 block text-ix-yellow">{previousQuote.accent}</span></span>
              </div>
              <div aria-hidden="true" className="welcome-cube-face welcome-cube-back" />
              <div aria-hidden="true" className="welcome-cube-face welcome-cube-bottom" />
            </div>
          </div>
          <p className="mt-[clamp(1rem,3.5vh,2rem)] max-w-xl text-lg opacity-90 sm:text-xl">
            Beantwoord vier korte vragen. Daarna stap je in onze labs en zie je per technologie wat het voor jouw bedrijf betekent.
          </p>
          <div className="mt-[clamp(1.25rem,4.5vh,2.5rem)] flex flex-wrap items-center gap-4">
            <button onClick={onStart} className="rounded-full bg-ix-yellow px-10 py-[clamp(.875rem,2.2vh,1.25rem)] font-display text-2xl font-semibold text-ix-purple-deep shadow-pop transition hover:-translate-y-1">
              Start mijn ontdekking →
            </button>
            <button onClick={onTour} className="relative z-10 rounded-full border-2 border-primary-foreground bg-primary px-7 py-3 font-display text-lg font-semibold text-primary-foreground transition hover:bg-primary-foreground hover:text-primary">
              Direct naar de 360°-tour →
            </button>
          </div>
        </div>
        <p className="relative z-10 text-sm opacity-90">iXperium – Centre of Expertise · ± 6 minuten · werkt met muis, touch en VR-bril</p>
      </div>
    </main>
  );
}

/* ---------- iXo setup ---------- */
export function GuideSetup({ guideEnabled, voiceEnabled, onGuideEnabledChange, onVoiceEnabledChange, onBack, onNext }: {
  guideEnabled: boolean;
  voiceEnabled: boolean;
  onGuideEnabledChange: (enabled: boolean) => void;
  onVoiceEnabledChange: (enabled: boolean) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const option = (selected: boolean) => `flex items-center justify-center gap-2 rounded-2xl border-2 px-5 py-4 font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${selected
    ? "border-primary bg-primary text-primary-foreground"
    : "border-border bg-card text-foreground hover:border-primary"}`;
  return (
    <main className="mx-auto grid w-full max-w-5xl items-center gap-10 px-6 py-[clamp(1.25rem,5vh,3rem)] md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="min-w-0 animate-rise">
        <p className="font-display text-sm font-semibold uppercase tracking-wider text-primary">Persoonlijke instellingen</p>
        <h1 className="mt-2 text-4xl font-bold leading-tight sm:text-5xl">Wil je iXo als persoonlijke gids?</h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">iXo begeleidt je door de vragen en de tour. Je kunt ook zonder gids verder.</p>

        <fieldset className="mt-[clamp(1rem,3.5vh,2rem)]">
          <legend className="font-display text-lg font-semibold">Gids</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <button type="button" aria-pressed={guideEnabled} onMouseDown={(e) => e.preventDefault()} onClick={() => onGuideEnabledChange(true)} className={option(guideEnabled)}>iXo gebruiken</button>
            <button type="button" aria-pressed={!guideEnabled} onMouseDown={(e) => e.preventDefault()} onClick={() => onGuideEnabledChange(false)} className={option(!guideEnabled)}>Zonder iXo verder</button>
          </div>
        </fieldset>

        <fieldset className="mt-6" disabled={!guideEnabled}>
          <legend className="font-display text-lg font-semibold">Stem van iXo</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <AudioButton icon="sound" aria-pressed={guideEnabled && voiceEnabled} onClick={() => onVoiceEnabledChange(true)}
              className={guideEnabled && voiceEnabled ? "ring-4 ring-secondary" : ""}>Stem aan</AudioButton>
            <AudioButton icon="muted" aria-pressed={guideEnabled && !voiceEnabled} onClick={() => onVoiceEnabledChange(false)}
              className={guideEnabled && !voiceEnabled ? "ring-4 ring-secondary" : ""}>Stem uit</AudioButton>
          </div>
          {!guideEnabled && <p className="mt-2 text-sm text-muted-foreground">De stem is alleen beschikbaar met iXo als gids.</p>}
        </fieldset>

        <div className="mt-[clamp(1.25rem,4.5vh,2.5rem)] flex items-center justify-between gap-4">
          <button onClick={onBack} className="rounded-full px-5 py-3 font-semibold text-primary hover:bg-muted">← Terug</button>
          <button onClick={onNext} className="rounded-full bg-primary px-8 py-4 font-display text-lg font-semibold text-primary-foreground shadow-pop transition hover:-translate-y-0.5">Volgende →</button>
        </div>
      </div>
      <div className="flex min-w-0 justify-center">
        <IxoGuide message={IXO_INTRODUCTION} featured showBubble={false} mood={guideEnabled ? "neutral" : "sad"} voiceEnabled={voiceEnabled} onVoiceEnabledChange={onVoiceEnabledChange} />
      </div>
    </main>
  );
}

function Logo({ className = "h-9" }: { light?: boolean; className?: string }) {
  return <img src={logo.url} alt="iXplore" className={`block w-auto max-w-full shrink-0 object-contain ${className}`} />;
}

/* ---------- Header & progress ---------- */
function Header({ idx, step, onJump, onRestart }: { idx: number; step: Step; onJump: (s: Step) => void; onRestart: () => void }) {
  const pct = (idx / (STEPS.length - 1)) * 100;
  return (
    <header className="sticky top-0 z-30 bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 lg:gap-4">
        <Logo className="h-7 shrink-0" />
        <nav aria-label="Jouw ontdekkingsroute" className="hidden min-w-0 flex-1 md:block">
          <ol className="flex items-start">
            {STEPS.slice(1).map((st, i) => (
              <li key={st} className="relative min-w-0 flex-1">
                {i < STEPS.length - 2 && <span aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-3 h-0.5 w-full ${i + 1 < idx ? "bg-ix-yellow" : "bg-primary-foreground/25"}`} />}
                <button onClick={() => onJump(st)} aria-current={st === step ? "step" : undefined}
                  className={`relative flex w-full flex-col items-center gap-1 rounded-lg py-0.5 text-[clamp(0.6rem,0.9vw,0.875rem)] font-semibold transition hover:bg-primary-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ix-yellow ${st === step ? "text-ix-yellow" : i + 1 < idx ? "text-primary-foreground" : "text-primary-foreground/60"}`}>
                  <span aria-hidden="true" className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs ${st === step ? "border-ix-yellow bg-ix-yellow text-ix-purple-deep ring-4 ring-ix-yellow/20" : i + 1 < idx ? "border-ix-yellow bg-ix-yellow text-ix-purple-deep" : "border-primary-foreground/40 bg-primary"}`}>
                    {i + 1 < idx ? "✓" : i + 1}
                  </span>
                  <span className="whitespace-nowrap">{LABELS[st]}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <span className="ml-auto text-sm font-semibold md:hidden">{LABELS[step]} · {idx}/{STEPS.length - 1}</span>
        <button onClick={onRestart} className="shrink-0 whitespace-nowrap rounded-full border-2 border-primary-foreground px-4 py-1.5 text-sm font-semibold hover:bg-primary-foreground hover:text-primary">↺ Opnieuw</button>
      </div>
      <div className="h-1.5 bg-ix-purple-deep">
        <div className="h-full bg-gradient-to-r from-ix-purple via-ix-pink to-ix-cyan transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </header>
  );
}

function QuestionShell({ n, title, sub, children, onBack, onNext, canNext, nextLabel = "Volgende" }: {
  n: number; title: string; sub: string; children: React.ReactNode; onBack: () => void; onNext: () => void; canNext: boolean; nextLabel?: string;
}) {
  const colors = ["bg-ix-cyan", "bg-ix-yellow", "bg-ix-pink", "bg-ix-cyan"];
  // Lange vragen krijgen een kleinere kop, zodat vraag, antwoord en knoppen samen in beeld passen.
  const size = title.length > 110
    ? "md:text-[clamp(1.5rem,min(2.6vw,4.2vh),2.25rem)]"
    : title.length > 45
      ? "md:text-[clamp(1.625rem,min(3.2vw,5vh),2.875rem)]"
      : "md:text-[clamp(1.875rem,min(4.2vw,6.5vh),3.75rem)]";
  return (
    <main className="ixo-lane mx-auto w-full max-w-5xl animate-rise px-6 py-[clamp(1.25rem,6vh,4rem)] [--ixo-lane-max:64rem]">
      <div className="mb-[clamp(1.25rem,4.5vh,2.5rem)] flex items-start gap-5">
        <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-xl font-display text-3xl font-bold text-ix-purple-deep ${colors[n - 1]}`}>{n}</div>
        <div>
          <h1 className={`text-3xl font-bold leading-tight ${size}`}>{title}</h1>
          <p className="mt-2 text-lg text-muted-foreground">{sub}</p>
        </div>
      </div>
      {children}
      <div className="mt-[clamp(1.25rem,4.5vh,2.5rem)] flex justify-between">
        <button onClick={onBack} className="rounded-full px-6 py-3 font-semibold hover:bg-muted">← Terug</button>
        <button disabled={!canNext} onClick={onNext} className="rounded-full bg-primary px-8 py-4 font-display text-xl text-primary-foreground shadow-pop transition enabled:hover:-translate-y-0.5 disabled:opacity-40">
          {nextLabel} →
        </button>
      </div>
    </main>
  );
}

export function TechnologyPlanets({ chosen, onChange, onDone }: {
  chosen: TechId[];
  onChange: (selected: TechId[]) => void;
  /** Gaat automatisch door naar "maak mijn route" zodra elke technologie is beantwoord. */
  onDone: () => void;
}) {
  const [selectedId, setSelectedId] = useState<TechId>(techs[0]!.id);
  const [seen, setSeen] = useState<TechId[]>([]);
  const selected = techs.find((tech) => tech.id === selectedId)!;
  const done = seen.length === techs.length;
  const doneCb = useRef(onDone);
  doneCb.current = onDone;

  const choose = (relevant: boolean) => {
    onChange(relevant ? [...new Set([...chosen, selectedId])] : chosen.filter((id) => id !== selectedId));
    const nextSeen = seen.includes(selectedId) ? seen : [...seen, selectedId];
    setSeen(nextSeen);
    if (nextSeen.length === techs.length) return;
    const index = techs.findIndex((tech) => tech.id === selectedId);
    setSelectedId(techs[(index + 1) % techs.length]!.id);
  };

  // Alle technieken langsgegaan -> even laten zien dat het compleet is, dan door naar de route.
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => doneCb.current(), 1200);
    return () => clearTimeout(t);
  }, [done]);

  return (
    <>
      <div className="relative mx-auto aspect-square w-(--orbit)" data-ixo-avoid
        style={{ "--orbit": "min(72vw, 33.75rem, max(23.75rem, calc(100dvh - 19rem)))", "--orbit-radius": "calc(var(--orbit) / 2)" } as React.CSSProperties}>
      <div className="pointer-events-none absolute inset-0 rounded-full border-2 border-dashed border-primary/25" aria-hidden />

      <div className="planet-orbit absolute inset-0">
        <StarField />
        {techs.map((tech, index) => {
          const angle = index * (360 / techs.length);
          const active = tech.id === selectedId;
          const isChosen = chosen.includes(tech.id);
          return (
            <div key={tech.id} className="absolute left-1/2 top-1/2"
              style={{ transform: `rotate(${angle}deg) translateX(var(--orbit-radius)) rotate(${-angle}deg)` }}>
              <div className="planet-counter-orbit">
                <PlanetRing half="back" index={index} />
                <button type="button" onClick={() => setSelectedId(tech.id)} aria-pressed={active}
                  aria-label={`Bekijk ${tech.label}`}
                  className={`absolute left-0 top-0 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 rounded-full border-2 p-2 text-center transition-colors sm:h-24 sm:w-24 ${active ? "border-primary bg-secondary shadow-pop ring-4 ring-ix-yellow" : "border-border bg-card hover:border-primary"}`}>
                  <img src={technologyIcons[tech.id]} alt="" aria-hidden className="h-9 w-9 object-contain sm:h-11 sm:w-11" />
                  <span className="relative z-20 font-display text-[11px] font-semibold leading-tight [text-shadow:0_0_3px_var(--card),0_0_3px_var(--card)] sm:text-xs">{tech.label}</span>
                  {isChosen && <span className="absolute right-0 top-0 grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground" aria-label="Gekozen">✓</span>}
                </button>
                <PlanetRing half="front" index={index} />
              </div>
            </div>
          );
        })}
      </div>

      <TechFlipCard tech={selected} />
      </div>

      <div className="mt-[clamp(3rem,7vh,4rem)]">
        <p className="text-center text-sm font-semibold text-muted-foreground">Is {selected.label} relevant voor jullie?</p>
        <ChoiceButtons label={selected.label} onChoose={choose} />
      </div>

      {done ? (
        <p role="status" className="mt-4 text-center font-display text-lg font-semibold text-primary sm:text-2xl">
          Alle technologieën bekeken — ik maak je route…
        </p>
      ) : (
        <p className="mt-4 text-center text-sm font-semibold text-muted-foreground">
          {seen.length} van {techs.length} technologieën bekeken
        </p>
      )}
    </>
  );
}

/** Afbeelding per techniek; voeg hier later echte foto's toe, anders wordt de placeholder gebruikt. */
const techImages: Partial<Record<TechId, string>> = {};

function ChoiceButtons({ label, onChoose, light }: { label: string; onChoose: (relevant: boolean) => void; light?: boolean }) {
  const stop = (e: React.MouseEvent, v: boolean) => { e.stopPropagation(); onChoose(v); };
  return (
    <div className="mt-3 flex w-full justify-center gap-3">
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={(e) => stop(e, true)} aria-label={`Ja, ${label} is relevant`}
        className="min-w-14 rounded-full bg-primary px-3 py-1.5 font-display text-sm font-semibold text-primary-foreground hover:opacity-90 sm:min-w-20 sm:px-4 sm:py-2 sm:text-base">Ja</button>
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={(e) => stop(e, false)} aria-label={`Nee, ${label} is niet relevant`}
        className={`min-w-14 rounded-full border-2 px-3 py-1.5 font-display text-sm font-semibold sm:min-w-20 sm:px-4 sm:py-2 sm:text-base ${light ? "border-primary-foreground bg-ix-purple-deep/60 text-primary-foreground hover:bg-ix-purple-deep/80" : "border-primary hover:bg-muted"}`}>Nee</button>
    </div>
  );
}

/** Centrale techniekkaart: voorkant info, achterkant foto. Draait om bij hover (of tik), met lichte 3D-kanteling op de muis. */
function TechFlipCard({ tech }: { tech: (typeof techs)[number] }) {
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [hovering, setHovering] = useState(false);
  useEffect(() => setFlipped(false), [tech.id]);
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTilt({ x: ((e.clientY - r.top) / r.height - 0.5) * -24, y: ((e.clientX - r.left) / r.width - 0.5) * 24 });
  };
  const face = "absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-full border-2 border-primary text-center shadow-soft [backface-visibility:hidden] [transform-style:preserve-3d]";
  return (
    <div className="absolute left-1/2 top-1/2 z-10 aspect-square w-[68%] -translate-x-1/2 -translate-y-1/2 cursor-pointer sm:w-[60%]" style={{ perspective: 900 }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => { setHovering(false); setTilt({ x: 0, y: 0 }); }}
      onMouseMove={onMove}
      onClick={() => setFlipped((f) => !f)}
      role="button" tabIndex={0} aria-label={flipped ? `Toon uitleg over ${tech.label}` : `Toon foto van ${tech.label}`}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFlipped((f) => !f); } }}>
      <div className="h-full w-full transition-transform duration-700 ease-out [transform-style:preserve-3d]"
        style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateZ(${hovering ? 30 : 0}px)` }}>
        <section aria-live="polite" data-testid="tech-card" data-flipped={flipped}
          className="relative h-full w-full transition-transform duration-[900ms] ease-in-out [transform-style:preserve-3d]"
          style={{ transform: `rotateY(${flipped ? 180 : 0}deg)` }}>
          <div className={`${face} border-[#7A3BA0] bg-[#662A88] p-3 text-white sm:p-5`} aria-hidden={flipped}>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-soft ring-2 ring-ix-yellow transition-transform duration-700 ease-out sm:h-16 sm:w-16" style={{ transform: `translateZ(${hovering ? 70 : 0}px)` }}>
              <img src={technologyIcons[tech.id]} alt="" aria-hidden className="h-8 w-8 object-contain sm:h-14 sm:w-14" />
            </span>
            <h2 className="mt-1 font-display text-base font-bold leading-tight transition-transform duration-700 ease-out sm:mt-2 sm:text-2xl" style={{ transform: `translateZ(${hovering ? 50 : 0}px)` }}>{tech.label}</h2>
            <p className="mt-2 hidden text-sm leading-snug text-white transition-transform duration-700 ease-out sm:block" style={{ transform: `translateZ(${hovering ? 30 : 0}px)` }}>{tech.desc}</p>
            <p className="mt-2 text-[10px] font-semibold text-white sm:text-xs" style={{ transform: `translateZ(${hovering ? 20 : 0}px)` }}>Klik voor een foto ›</p>
          </div>
          <div className={`${face} justify-end bg-ix-purple-deep p-4 sm:p-8`} style={{ transform: "rotateY(180deg)" }} aria-hidden={!flipped}>
            <img src={techImages[tech.id] ?? techPlaceholder.url} alt={`${tech.label} in de praktijk`} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-linear-to-t from-ix-purple-deep/85 via-transparent to-transparent" aria-hidden />
            <p className="relative mb-4 font-display text-sm font-bold text-primary-foreground transition-transform duration-700 ease-out sm:text-lg" style={{ transform: `translateZ(${hovering ? 50 : 0}px)` }}>{tech.label} in de praktijk</p>
          </div>
        </section>
      </div>
    </div>
  );
}

/** Dunne, schuine ring rond een planeet: achterste helft achter de bol, voorste helft ervoor. */
function PlanetRing({ half, index }: { half: "back" | "front"; index: number }) {
  const tilt = -18 + (index % 3) * 12;
  return (
    <svg viewBox="0 0 160 160" aria-hidden
      className={`pointer-events-none absolute left-0 top-0 h-32 w-32 text-[#662A88] sm:h-40 sm:w-40 ${half === "front" ? "z-10" : ""}`}
      style={{ transform: `translate(-50%,-62%) rotate(${tilt}deg)` }}>
      <ellipse cx="80" cy="80" rx="74" ry="16" fill="none" stroke="currentColor" strokeWidth="1.5"
        strokeDasharray={half === "front" ? "233 233" : "0 233 233"} pathLength={466} />
    </svg>
  );
}

const STARS: [number, number, number, number][] = [
  // x%, y%, grootte(px), kleur 0=paars 1=blauw 2=lichtpaars
  [8, 18, 7, 0], [18, 6, 4, 1], [30, 14, 5, 2], [70, 8, 6, 1], [86, 22, 4, 0], [94, 44, 6, 2],
  [90, 70, 5, 1], [78, 92, 7, 0], [55, 97, 4, 2], [24, 88, 6, 1], [6, 66, 4, 2], [3, 40, 5, 1],
  [22, 34, 3, 0], [76, 30, 3, 2], [80, 62, 4, 0], [20, 64, 3, 1], [42, 4, 3, 0], [62, 88, 3, 1],
];
const STAR_TONE = ["text-ix-purple/50", "text-ix-cyan/70", "text-primary/25"];

function StarField() {
  return (
    <div className="pointer-events-none absolute inset-[-6%]" aria-hidden>
      {STARS.map(([x, y, size, c], i) => (
        <svg key={i} viewBox="0 0 10 10" className={`absolute ${STAR_TONE[c]}`}
          style={{ left: `${x}%`, top: `${y}%`, width: size * 2, height: size * 2 }}>
          <path d="M5 0 L6 4 L10 5 L6 6 L5 10 L4 6 L0 5 L4 4 Z" fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}

/* ---------- Route ---------- */
const BG: Record<string, string> = { "ix-purple": "bg-ix-purple text-primary-foreground", "ix-pink": "bg-ix-pink text-ix-purple-deep", "ix-yellow": "bg-ix-yellow text-ix-purple-deep", "ix-cyan": "bg-ix-cyan text-ix-purple-deep" };

function RouteStep({ answers, onBack, onStart }: { answers: Answers; onBack: () => void; onStart: (l: LabId) => void }) {
  const route = useMemo(() => buildRoute(answers), [answers]);
  const [hover, setHover] = useState(0);
  return (
    <main className="animate-rise flex flex-1 flex-col bg-ix-purple-deep text-primary-foreground">
      <section className="ixo-lane mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-8">
        <p className="font-display text-lg text-ix-cyan">Speciaal voor {answers.company}</p>
        <h1 className="text-4xl font-bold sm:text-5xl">Jouw ontdekkingsroute</h1>
        <p className="mt-3 max-w-3xl opacity-85">{IXO_ROUTE}</p>
        <p className="mt-3 max-w-2xl text-sm opacity-75">
          Voor {answers.company} weegt iXo jullie werkzaamheden ({answers.products}), de uitdaging “{answers.challenge}” en de gekozen technologieën mee. Je kunt in de tour altijd vrij wisselen.
        </p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {route.map(({ lab, reasons }, i) => (
            <li key={lab.id} {...cardTiltProps} onMouseEnter={() => setHover(i)}
              className={`ix-tilt-card flex flex-col rounded-xl border-b-4 bg-primary-foreground/10 p-5 transition ${hover === i ? "border-ix-cyan bg-primary-foreground/15" : "border-transparent"}`}>
              <div className="ix-tilt-layer ix-tilt-high flex items-center gap-3">
                <img src={labIcons[lab.id]} alt="" aria-hidden className="h-9 w-9 shrink-0 object-contain" />
                {i === 0 && <span className="rounded-full bg-ix-yellow px-2 py-0.5 text-xs font-bold text-ix-purple-deep">Beste match</span>}
              </div>
              <h2 className="ix-tilt-layer mt-3 text-xl font-bold">{lab.name}</h2>
              <p className="ix-tilt-layer mt-1 text-sm opacity-80">{lab.tagline}</p>
              <ul className="ix-tilt-layer mt-3 space-y-1 text-sm">
                {reasons.map((r) => <li key={r}>✓ {r}</li>)}
              </ul>
              <button onClick={() => onStart(lab.id)} className="ix-tilt-layer ix-tilt-low mt-auto pt-4 text-left text-sm font-bold text-ix-cyan hover:underline">Begin hier ›</button>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex justify-between">
          <button onClick={onBack} className="rounded-full px-6 py-3 font-semibold hover:bg-primary-foreground/10">← Terug</button>
          <button onClick={() => onStart(route[0]!.lab.id)} className="rounded-full bg-ix-yellow px-8 py-4 font-display text-xl font-semibold text-ix-purple-deep hover:-translate-y-0.5">Stap de 360°-tour in →</button>
        </div>
      </section>
    </main>
  );
}

/* ---------- Tour ---------- */
type TourStop = { lab: LabId; kind: "intro" | "spot" | "outro"; hid?: string };

function Tour({ state, setLab, onVisit, onSave, onFinish, guideEnabled, voiceEnabled, onVoiceEnabledChange }: {
  guideEnabled: boolean;
  state: State; setLab: (l: LabId) => void; onVisit: (k: string) => void; onSave: (k: string) => void; onFinish: () => void;
  voiceEnabled: boolean; onVoiceEnabledChange: (enabled: boolean) => void;
}) {
  const route = useMemo(() => buildRoute(state.answers), [state.answers]);
  const stops = useMemo<TourStop[]>(() => route.flatMap(({ lab: l }) => [
    { lab: l.id, kind: "intro" as const },
    ...l.hotspots.map((h) => ({ lab: l.id, kind: "spot" as const, hid: h.id })),
    { lab: l.id, kind: "outro" as const },
  ]), [route]);
  const guided = true;
  const [hub, setHub] = useState(true);
  const hubLab = useMemo<Lab>(() => ({
    id: "hub" as LabId, name: "iXperium-etalage", tagline: "Jouw startpunt", pano: etalageSky.url, color: "ix-purple", hex: "#60318F",
    hotspots: route.map(({ lab: l }, i) => ({
      id: l.id, yaw: [-60, -20, 20, 60][i] ?? 0, pitch: -6, title: `${l.name} ›`, tech: "", what: "", apply: () => "", example: "", cost: "", time: "",
    })),
  }), [route]);
  const [auto, setAuto] = useState(false);
  const [pos, setPos] = useState(() => Math.max(0, stops.findIndex((x) => x.lab === state.lab)));
  const lab = labs.find((l) => l.id === state.lab)!;
  const [active, setActive] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ yaw: number; pitch: number } | null>(null);
  const hot = lab.hotspots.find((h) => h.id === active);
  const hotIcon = hot ? hotspotIcon(lab.id, hot.id) : undefined;
  const total = labs.reduce((n, l) => n + l.hotspots.length, 0);
  const noun = sectorNoun(state.answers.sector);
  const stop = stops[pos];
  const routeIdx = route.findIndex((r) => r.lab.id === lab.id);
  const reasons = route[routeIdx]?.reasons ?? [];
  const nextLab = route[routeIdx + 1]?.lab;

  const open = (id: string) => {
    const h = lab.hotspots.find((x) => x.id === id);
    setActive(id); onVisit(`${lab.id}:${id}`);
    if (h) setFocus({ yaw: h.yaw, pitch: h.pitch });
    if (guided) { const i = stops.findIndex((x) => x.lab === lab.id && x.hid === id); if (i >= 0) setPos(i); }
  };

  // Gids-modus: elke stop stuurt camera, lab en info-kaart aan
  useEffect(() => {
    if (hub || !guided || !stop) return;
    if (stop.lab !== state.lab) setLab(stop.lab);
    const l = labs.find((x) => x.id === stop.lab)!;
    if (stop.kind === "spot") {
      const h = l.hotspots.find((x) => x.id === stop.hid)!;
      setActive(h.id); onVisit(`${l.id}:${h.id}`); setFocus({ yaw: h.yaw, pitch: h.pitch });
    } else {
      setActive(null); setFocus({ yaw: stop.kind === "intro" ? -30 : 30, pitch: 0 });
    }
  }, [pos, guided, hub]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hub || !guided || !auto) return;
    if (pos >= stops.length - 1) { setAuto(false); return; }
    const t = setTimeout(() => setPos((p) => p + 1), stop?.kind === "spot" ? 9000 : 6000);
    return () => clearTimeout(t);
  }, [auto, guided, pos, stops.length, stop?.kind]);

  const go = (d: number) => { setAuto(false); setPos((p) => Math.min(stops.length - 1, Math.max(0, p + d))); };
  const jumpLab = (id: LabId) => {
    setActive(null); setHub(false); setLab(id); setFocus({ yaw: -30, pitch: 0 });
    if (guided) setPos(stops.findIndex((x) => x.lab === id && x.kind === "intro"));
    else setLab(id);
  };

  const spotNum = stop?.kind === "spot" ? lab.hotspots.findIndex((h) => h.id === stop.hid) + 1 : 0;
  const company = state.answers.company || "jouw bedrijf";
  const guideMessage = hub
    ? IXO_TOUR_START
    : hot
      ? `${hot.what} ${hot.apply(state.answers, noun)}`
      : stop?.kind === "outro"
        ? nextLab
          ? `Dit was het ${lab.name}. We gaan verder naar het ${nextLab.name}.`
          : `Je hebt alle labs verkend. Je bewaarde toepassingen voor ${company} staan in je overzicht.`
        : `Welkom in het ${lab.name}. Klik op een technologie voor uitleg.`;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      {guideEnabled && <IxoGuide wide message={guideMessage} voiceEnabled={voiceEnabled} onVoiceEnabledChange={onVoiceEnabledChange} />}
      <div className="flex items-center gap-x-2 gap-y-1.5 border-b border-border bg-card px-4 py-2 max-md:overflow-x-auto md:flex-wrap">
        <button onClick={() => { setHub(true); setAuto(false); setActive(null); setFocus({ yaw: 0, pitch: 0 }); }}
          className={`flex shrink-0 items-center gap-2 rounded-full border-2 px-3 py-1.5 text-sm font-semibold transition 2xl:px-4 2xl:py-2 2xl:text-base ${hub ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>
          ⌂ Startpunt
        </button>
        {route.map(({ lab: l }, i) => {
          const seen = l.hotspots.filter((h) => state.visited.includes(`${l.id}:${h.id}`)).length;
          return (
            <button key={l.id} onClick={() => jumpLab(l.id)}
              className={`flex shrink-0 items-center gap-2 rounded-full border-2 px-3 py-1.5 text-sm font-semibold transition 2xl:px-4 2xl:py-2 2xl:text-base ${!hub && l.id === lab.id ? "border-primary " + BG[l.color] : "border-border hover:border-primary"}`}>
              <img src={labIcons[l.id]} alt="" aria-hidden className="h-6 w-6 shrink-0 object-contain" />
              <span className="font-display">{i + 1}.</span> {l.name}
              <span className="rounded-full bg-background/70 px-2 text-xs text-foreground md:max-[1499px]:hidden">{seen}/{l.hotspots.length}</span>
            </button>
          );
        })}
        <div className="ml-auto flex shrink-0 items-center gap-2">
        <button onClick={onFinish} className="shrink-0 rounded-full bg-primary px-4 py-1.5 font-display text-primary-foreground 2xl:px-5 2xl:py-2">Afronden →</button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1">
        <Viewer360 lab={hub ? hubLab : lab} activeId={hub ? null : active} visited={state.visited} onHotspot={(id) => (hub ? jumpLab(id as LabId) : open(id))} focus={focus} />

        {hub && (
          <div className="absolute left-3 top-4 max-w-xs animate-rise sm:left-4">
            <div className="rounded-xl bg-primary p-4 text-primary-foreground shadow-soft">
              <p className="text-[11px] font-bold uppercase tracking-widest opacity-80">Startpunt · 360°</p>
              <h2 className="mt-1 text-xl font-bold leading-tight">Welkom in de iXperium-etalage</h2>
              <p className="mt-1 text-sm opacity-90">Kijk vrij rond door te slepen. Klik op een lab-punt om erheen te lopen.</p>
              <div className="mt-3 flex flex-col gap-1.5">
                {route.map(({ lab: l }, i) => (
                  <button key={l.id} onClick={() => jumpLab(l.id)} className={`flex items-center justify-between rounded-full border border-primary-foreground/40 px-3 py-1.5 text-left text-sm font-bold ${BG[l.color]}`}>
                    <span><img src={labIcons[l.id]} alt="" aria-hidden className="mr-2 inline-block h-5 w-5 align-middle object-contain" />{i + 1}. {l.name}{i === 0 ? " · beste match" : ""}</span><span aria-hidden>›</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {hub && (
          <div key="audio-hub" className="pointer-events-none absolute inset-x-3 bottom-4 flex justify-center"><AudioGuide src={tourBegin.url} title="iXperium tour begin" /></div>
        )}
        {!hub && lab.id === "ushape" && (
          <div key="audio-ushape" className={`pointer-events-none absolute inset-x-3 flex justify-center ${guided ? "bottom-20" : "bottom-4"} ${hot ? "max-sm:hidden" : ""}`}><AudioGuide src={ushapeAudio.url} title="Ushape tour" /></div>
        )}

        {!hub && guided && (
          <div className="absolute inset-x-0 top-0 h-1.5 bg-background/30">
            <div className="h-full bg-secondary transition-all duration-700" style={{ width: `${((pos + 1) / stops.length) * 100}%` }} />
          </div>
        )}

        {!hub && (!guided || stop?.kind !== "spot") && (
          <div className="pointer-events-none absolute left-3 top-4 max-w-xs">
            {!guided && (
              <>
                <div className={`pointer-events-auto rounded-xl p-3 shadow-soft ${BG[lab.color]}`}>
                  <h2 className="text-lg font-bold leading-none"><img src={labIcons[lab.id]} alt="" aria-hidden className="mr-2 inline-block h-6 w-6 align-middle object-contain" />{lab.name}</h2>
                  <p className="mt-1 text-sm opacity-90">{lab.tagline}</p>
                  <p className="mt-1 text-xs opacity-80">Sleep om rond te kijken · klik op de genummerde punten</p>
                </div>
                <div className="pointer-events-auto mt-3 flex flex-wrap gap-2">
                  {lab.hotspots.map((h, i) => {
                    const icon = hotspotIcon(lab.id, h.id);
                    return (
                      <button key={h.id} onClick={() => open(h.id)}
                        className={`rounded-full px-2.5 py-1 text-xs font-bold shadow-soft ${active === h.id ? "bg-secondary" : state.visited.includes(`${lab.id}:${h.id}`) ? "bg-accent" : "bg-card"}`}>
                        {icon && <img src={icon} alt="" aria-hidden className="mr-1 inline-block h-4 w-4 align-middle object-contain" />}{i + 1}. {h.title}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {!hub && guided && stop && stop.kind !== "spot" && (
          <div key={pos} className="absolute left-3 top-4 max-w-xs animate-rise sm:left-4">
            <div className={`rounded-xl p-4 shadow-soft ${BG[lab.color]}`}>
              {stop.kind === "intro" ? (
                <>
                  <p className="text-[11px] font-bold uppercase tracking-widest opacity-80">Stop {routeIdx + 1} van {route.length} · jouw route</p>
                  <h2 className="mt-1 text-xl font-bold leading-tight"><img src={labIcons[lab.id]} alt="" aria-hidden className="mr-2 inline-block h-6 w-6 align-middle object-contain" />Welkom in het {lab.name}</h2>
                  <p className="mt-1 text-sm opacity-90">{lab.tagline}</p>
                  <ul className="mt-2 space-y-0.5 text-xs font-semibold">
                    {reasons.map((r) => <li key={r}>✓ {r}</li>)}
                  </ul>
                  <p className="mt-2 text-xs opacity-80">Je gids laat je {lab.hotspots.length} plekken zien die relevant zijn voor {state.answers.company || "jouw bedrijf"}.</p>
                </>
              ) : (
                <>
                  <p className="text-[11px] font-bold uppercase tracking-widest opacity-80">{lab.name} afgerond</p>
                  <h2 className="mt-1 text-xl font-bold leading-tight">
                    {nextLab ? `Loop mee naar het ${nextLab.name}` : "Je hebt de hele rondleiding gezien!"}
                  </h2>
                  <p className="mt-1 text-sm opacity-90">
                    {lab.hotspots.filter((h) => state.saved.includes(`${lab.id}:${h.id}`)).length} van {lab.hotspots.length} toepassingen bewaard in je overzicht.
                  </p>
                  {!nextLab && (
                    <button onClick={onFinish} className="mt-3 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">Bekijk mijn overzicht →</button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        <div data-ixo-avoid className="pointer-events-none absolute bottom-4 left-4 hidden rounded-full bg-card/90 px-3 py-1 text-xs font-bold shadow-soft lg:block">
          {state.visited.length}/{total} toepassingen ontdekt
        </div>

        {!hub && guided && (
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-card/95 p-1 text-sm shadow-soft">
            <button onClick={() => go(-1)} disabled={pos === 0} className="rounded-full px-4 py-2 font-bold hover:bg-muted disabled:opacity-40">← Vorige</button>
            <button onClick={() => setAuto((v) => !v)} className="rounded-full bg-secondary px-4 py-2 font-bold" aria-label={auto ? "Pauzeer" : "Automatisch afspelen"}>
              {auto ? "❚❚ Pauze" : "▶ Auto"}
            </button>
            <span className="hidden px-2 text-sm font-semibold text-muted-foreground sm:inline">{pos + 1}/{stops.length}</span>
            <button onClick={() => go(1)} disabled={pos === stops.length - 1} className="rounded-full bg-primary px-5 py-2 font-display text-primary-foreground disabled:opacity-40">
              {stop?.kind === "outro" && nextLab ? "Naar volgend lab →" : "Volgende →"}
            </button>
          </div>
        )}

        {!hub && hot && (
          <aside key={hot.id} className="absolute inset-x-3 bottom-20 max-h-[45%] animate-rise overflow-y-auto rounded-xl bg-card/95 p-4 text-sm shadow-soft backdrop-blur sm:inset-x-auto sm:right-4 sm:top-4 sm:bottom-auto sm:max-h-[70%] sm:w-80">
            <div className="flex items-start justify-between gap-3">
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide">
                {guided && spotNum ? `Plek ${spotNum}/${lab.hotspots.length} · ` : ""}{hot.tech}
              </span>
              {!guided && <button onClick={() => setActive(null)} aria-label="Sluiten" className="grid h-7 w-7 place-items-center rounded-full hover:bg-muted">✕</button>}
            </div>
            <h3 className="mt-2 text-lg font-bold leading-tight">{hotIcon && <img src={hotIcon} alt="" aria-hidden className="mr-2 inline-block h-7 w-7 align-middle object-contain" />}{hot.title}</h3>
            <p className="mt-1 text-muted-foreground">{hot.what}</p>
            <div className="mt-3 rounded-lg border-l-4 border-ix-cyan bg-muted p-3">
              <p className="text-[11px] font-bold uppercase">Wat kan {state.answers.company || "jouw bedrijf"} hiermee?</p>
              <p className="mt-1 font-semibold leading-snug">{hot.apply(state.answers, noun)}</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-ix-yellow/30 p-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Geschatte kosten</p>
                <p className="mt-0.5 font-bold leading-tight">{hot.cost}</p>
              </div>
              <div className="rounded-lg bg-ix-cyan/25 p-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Implementatietijd</p>
                <p className="mt-0.5 font-bold leading-tight">{hot.time}</p>
              </div>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">Indicatief; hangt af van jullie situatie.</p>
            <p className="mt-2 text-xs text-muted-foreground">💡 {hot.example}</p>
            {(() => {
              const k = `${lab.id}:${hot.id}`; const on = state.saved.includes(k);
              return (
                <button onClick={() => onSave(k)} className={`mt-3 w-full rounded-full border-2 border-primary py-1.5 text-sm font-bold ${on ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                  {on ? "★ Bewaard in mijn overzicht" : "☆ Bewaar voor mijn overzicht"}
                </button>
              );
            })()}
          </aside>
        )}
      </div>
    </main>
  );
}

/* ---------- Collaborate ---------- */
function Collaborate({ state, onBack, onRestart }: { state: State; onBack: () => void; onRestart: () => void }) {
  const a = state.answers;
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "", format: "Kennismaking op locatie" });
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [sent, setSent] = useState(false);
  const noun = sectorNoun(a.sector);
  const savedItems = state.saved.map((k) => {
    const [lid, hid] = k.split(":");
    const lab = labs.find((l) => l.id === lid)!;
    return { lab, h: lab.hotspots.find((h) => h.id === hid)! };
  }).filter((x) => x.h);
  const top = buildRoute(a)[0]!.lab;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const er: { name?: string; email?: string } = {};
    if (form.name.trim().length < 2) er.name = "Vul je naam in";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) er.email = "Vul een geldig e-mailadres in";
    setErrors(er);
    if (!Object.keys(er).length) setSent(true);
  };

  if (sent) return (
    <main className="ixo-lane mx-auto w-full max-w-3xl animate-rise px-6 py-[clamp(2rem,9vh,5rem)] text-center [--ixo-lane-max:48rem]">
      <div className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-ix-yellow text-6xl shadow-pop">🎉</div>
      <h1 className="mt-8 text-5xl font-bold">Bedankt, {form.name.split(" ")[0]}!</h1>
      <p className="mt-4 text-xl text-muted-foreground">We nemen binnen twee werkdagen contact op met {a.company} om een "{form.format.toLowerCase()}" te plannen. Startpunt: het {top.name}.</p>
      <button onClick={onRestart} className="mt-10 rounded-full bg-primary px-8 py-4 font-display text-xl text-primary-foreground shadow-pop">↺ Start opnieuw</button>
    </main>
  );

  const field = "w-full rounded-2xl border-2 border-primary bg-card px-4 py-3 outline-none focus:ring-4 focus:ring-ring";
  return (
    <main className="ixo-lane mx-auto grid w-full max-w-7xl animate-rise gap-8 px-6 py-[clamp(1.5rem,6vh,3rem)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section>
        <p className="font-display text-lg text-ix-pink">Persoonlijk overzicht</p>
        <h1 className="text-4xl font-bold md:text-[clamp(2.25rem,min(4.2vw,6.5vh),3.75rem)]">Dit kan {a.company} met iXperium</h1>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Bedrijf", a.company], ["Product", a.products], ["Uitdaging", a.challenge], ["Ontdekt", `${state.visited.length} toepassingen`]].map(([k, v], i) => (
            <div key={k} className={`min-w-0 hyphens-auto break-words rounded-xl p-4 ${["bg-ix-cyan", "bg-ix-yellow", "bg-ix-pink", "bg-muted"][i]} text-ix-purple-deep`}>
              <p className="text-xs font-bold uppercase">{k}</p><p className="mt-1 font-display text-base leading-tight xl:text-lg">{v}</p>
            </div>
          ))}
        </div>
        <h2 className="mt-10 text-2xl font-bold">Jouw bewaarde kansen</h2>
        {savedItems.length === 0 ? (
          <p className="mt-2 text-muted-foreground">Je hebt nog niets bewaard. <button onClick={onBack} className="font-bold underline">Terug naar de labs</button> en klik op ☆ bij een toepassing.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {savedItems.map(({ lab, h }) => (
              <li key={lab.id + h.id} className="rounded-xl border-2 border-primary bg-card p-5">
                <div className="flex items-center gap-2"><span className={`rounded-full px-3 py-0.5 text-xs font-bold ${BG[lab.color]}`}><img src={labIcons[lab.id]} alt="" aria-hidden className="mr-1 inline-block h-4 w-4 align-middle object-contain" />{lab.name}</span><span className="font-display text-lg">{hotspotIcon(lab.id, h.id) && <img src={hotspotIcon(lab.id, h.id)} alt="" aria-hidden className="mr-2 inline-block h-6 w-6 align-middle object-contain" />}{h.title}</span></div>
                <p className="mt-2">{h.apply(a, noun)}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-8 rounded-xl bg-primary p-6 text-primary-foreground">
          <p className="font-display text-sm uppercase opacity-80">Aanbevolen eerste stap</p>
          <p className="mt-1 text-2xl font-bold">Een co-creatiesessie in het {top.name}</p>
          <p className="mt-1 opacity-90">Samen met onderzoekers en studenten vertalen we jullie uitdaging naar een concreet experiment.</p>
        </div>
      </section>

      <form onSubmit={submit} noValidate className="h-fit rounded-xl border-2 border-primary bg-card p-6 shadow-pop sm:p-8">
        <h2 className="text-3xl font-bold">Start een samenwerking</h2>
        <p className="mt-1 text-muted-foreground">Je antwoorden en bewaarde kansen sturen we automatisch mee.</p>
        <div className="mt-6 space-y-4">
          <label className="block"><span className="mb-1 block font-semibold">Naam *</span>
            <input className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            {errors.name && <span className="text-sm font-semibold text-destructive">{errors.name}</span>}</label>
          <label className="block"><span className="mb-1 block font-semibold">E-mail *</span>
            <input type="email" className={field} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            {errors.email && <span className="text-sm font-semibold text-destructive">{errors.email}</span>}</label>
          <label className="block"><span className="mb-1 block font-semibold">Telefoon</span>
            <input className={field} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <fieldset><legend className="mb-2 font-semibold">Hoe wil je verder?</legend>
            <div className="flex flex-wrap gap-2">
              {["Kennismaking op locatie", "Online gesprek", "Co-creatiesessie"].map((f) => (
                <button type="button" key={f} onClick={() => setForm({ ...form, format: f })}
                  className={`rounded-full border-2 border-primary px-4 py-2 text-sm font-semibold ${form.format === f ? "bg-secondary" : ""}`}>{f}</button>
              ))}
            </div></fieldset>
          <label className="block"><span className="mb-1 block font-semibold">Bericht</span>
            <textarea rows={3} className={field} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
        </div>
        <button type="submit" className="mt-6 w-full rounded-full bg-primary py-4 font-display text-xl text-primary-foreground hover:opacity-90">Verstuur aanvraag →</button>
        <div className="mt-4 flex justify-between text-sm">
          <button type="button" onClick={onBack} className="font-semibold hover:underline">← Terug naar de labs</button>
          <button type="button" onClick={onRestart} className="font-semibold hover:underline">↺ Opnieuw beginnen</button>
        </div>
      </form>
    </main>
  );
}
