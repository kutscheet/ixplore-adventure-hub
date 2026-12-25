import { useEffect, useRef, useState } from "react";
import { AudioButton } from "./AudioButton";
import ixoStill from "@/assets/ixo-still.png.asset.json";
import { chooseIxoPlacement, type Obstacle } from "@/lib/ixo-placement";

const CONTROLS = "button, a[href], input, textarea, select, aside, form, .ix-tilt-card, [role='button'], [data-ixo-avoid]";
const TEXT = "h1, h2, h3, p, li, label, legend";

/** Alles wat leesbaar of klikbaar moet blijven en nu in beeld staat; tekst per regel, zodat witruimte vrij blijft. */
function collectObstacles(self: HTMLElement): Obstacle[] {
  const found: Obstacle[] = [];
  const add = (rect: DOMRect, weight: number) => {
    if (rect.width < 1 || rect.height < 1) return;
    if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right < 0 || rect.left > window.innerWidth) return;
    found.push({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, weight });
  };
  const shown = (item: HTMLElement) => !self.contains(item) && !item.closest("[aria-hidden='true']")
    && (typeof item.checkVisibility !== "function" || item.checkVisibility({ checkVisibilityCSS: true }));
  document.querySelectorAll<HTMLElement>(CONTROLS).forEach((item) => { if (shown(item)) add(item.getBoundingClientRect(), 20); });
  const range = typeof document.createRange === "function" ? document.createRange() : null;
  document.querySelectorAll<HTMLElement>(TEXT).forEach((item) => {
    if (!shown(item)) return;
    if (!range || typeof range.getClientRects !== "function") { add(item.getBoundingClientRect(), 2); return; }
    range.selectNodeContents(item);
    for (const rect of Array.from(range.getClientRects())) add(rect, 2);
  });
  return found;
}

/** iXo's uitdrukking; "sad" laat zijn ogen hangen, een traan vallen en hem inzakken. */
export type IxoMood = "neutral" | "sad";

function dutchVoice() {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((voice) => voice.lang.toLowerCase() === "nl-nl")
    ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("nl"));
}

/** Persoonlijke gids met opt-in Nederlandse spraak, leesbare ballon en rustige zwembeweging. */
export function IxoGuide({ message, voiceEnabled, onVoiceEnabledChange, showBubble = true, featured = false, mood = "neutral", wide = false }: {
  message: string;
  voiceEnabled: boolean;
  onVoiceEnabledChange: (enabled: boolean) => void;
  showBubble?: boolean;
  featured?: boolean;
  mood?: IxoMood;
  /** Pagina vult de hele breedte (360°-tour): iXo mag dan tot aan de schermrand. */
  wide?: boolean;
}) {
  const [visible, setVisible] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [replay, setReplay] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const activeUtterance = useRef<SpeechSynthesisUtterance | null>(null);
  const guide = useRef<HTMLDivElement>(null);
  const pupils = useRef<SVGGElement>(null);
  // Shared with the cursor drift so iXo never floats over text or controls.
  const obstacles = useRef<Obstacle[]>([]);
  const settleDrift = useRef<(() => void) | null>(null);

  // Pupil motion, gentle tilt and a small body drift share easing; the guide's layout position stays fixed.
  useEffect(() => {
    const node = guide.current;
    if (!node || reducedMotion) return;
    const media = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    // 2 cm per axis, measured from iXo's own corner.
    const MAX_DRIFT = 76;
    const MARGIN = 8;
    let frame = 0;
    let idle = 0;
    let previous = 0;
    const position = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const drift = { x: 0, y: 0 };
    const driftTarget = { x: 0, y: 0 };
    const coversContent = (left: number, top: number, width: number, height: number, x: number, y: number) =>
      [...obstacles.current, ...ownBubble()].some((rect) => {
        const l = left + x;
        const t = top + y;
        return !(l + width <= rect.left - 10 || l >= rect.right + 10 || t + height <= rect.top - 10 || t >= rect.bottom + 10);
      });
    // His own speech bubble stays readable too.
    const ownBubble = () => {
      const rect = node.querySelector(".ixo-bubble")?.getBoundingClientRect();
      return rect ? [{ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }] : [];
    };
    const animate = (time: number) => {
      const ease = 1 - Math.exp(-Math.min(64, time - previous || 16) / 180);
      previous = time;
      position.x += (target.x - position.x) * ease;
      position.y += (target.y - position.y) * ease;
      drift.x += (driftTarget.x - drift.x) * ease;
      drift.y += (driftTarget.y - drift.y) * ease;
      node.style.setProperty("--ixo-eye-x", `${position.x}px`);
      node.style.setProperty("--ixo-eye-y", `${position.y}px`);
      node.style.setProperty("--ixo-yaw", `${position.x * 1.25}deg`);
      node.style.setProperty("--ixo-pitch", `${-position.y}deg`);
      node.style.setProperty("--ixo-roll", `${position.x * 0.25}deg`);
      node.style.setProperty("--ixo-drift-x", `${drift.x}px`);
      node.style.setProperty("--ixo-drift-y", `${drift.y}px`);
      pupils.current?.setAttribute("transform", `translate(${position.x} ${position.y})`);
      if (Math.abs(target.x - position.x) + Math.abs(target.y - position.y) + Math.abs(driftTarget.x - drift.x) + Math.abs(driftTarget.y - drift.y) > 0.01) {
        frame = window.requestAnimationFrame(animate);
      } else {
        frame = 0;
      }
    };
    const start = () => {
      if (!frame) { previous = 0; frame = window.requestAnimationFrame(animate); }
    };
    const rest = () => { target.x = 0; target.y = 0; driftTarget.x = 0; driftTarget.y = 0; start(); };
    settleDrift.current = rest;
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !media.matches) return;
      const swimmer = node.querySelector<HTMLElement>(".ixo-swimmer");
      const bounds = (swimmer ?? node).getBoundingClientRect();
      // Home is the chosen spot, not the in-flight position while iXo swims there; otherwise the measured box minus the current drift.
      const placed = node.dataset["placed"] === "true";
      const left = placed ? parseFloat(node.style.getPropertyValue("--ixo-x")) || 0 : bounds.left - drift.x;
      const top = placed ? parseFloat(node.style.getPropertyValue("--ixo-y")) || 0 : bounds.top - drift.y;
      const dx = event.clientX - (left + bounds.width / 2);
      const dy = event.clientY - (top + bounds.width * 83 / 260);
      const distance = Math.max(180, Math.hypot(dx, dy));
      target.x = dx / distance * 4;
      target.y = dy / distance * 3;
      // iXo may never be pushed out of view by his own movement.
      const minX = MARGIN - left;
      const maxX = window.innerWidth - MARGIN - left - bounds.width;
      const minY = MARGIN - top;
      const maxY = window.innerHeight - MARGIN - top - bounds.height;
      driftTarget.x = Math.min(maxX, Math.max(minX, (dx / distance) * MAX_DRIFT));
      driftTarget.y = Math.min(maxY, Math.max(minY, (dy / distance) * MAX_DRIFT));
      // Shorten the same direction until iXo is clear of the text and buttons around him.
      for (let i = 0; i < 6 && coversContent(left, top, bounds.width, bounds.height, driftTarget.x, driftTarget.y); i += 1) {
        driftTarget.x *= 0.5;
        driftTarget.y *= 0.5;
      }
      start();
      window.clearTimeout(idle);
      idle = window.setTimeout(rest, 2400);
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("blur", rest);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("blur", rest);
      settleDrift.current = null;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(idle);
      node.style.removeProperty("--ixo-eye-x");
      node.style.removeProperty("--ixo-eye-y");
      node.style.removeProperty("--ixo-yaw");
      node.style.removeProperty("--ixo-pitch");
      node.style.removeProperty("--ixo-roll");
      node.style.removeProperty("--ixo-drift-x");
      node.style.removeProperty("--ixo-drift-y");
      pupils.current?.removeAttribute("transform");
    };
  }, [reducedMotion]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    setVisible(true);
    setPaused(false);
    setSpeaking(false);

    let finished = false;
    let fallback = 0;
    const finish = () => {
      if (finished) return;
      if (window.speechSynthesis?.paused) {
        fallback = window.setTimeout(finish, 1000);
        return;
      }
      finished = true;
      setSpeaking(false);
      setVisible(false);
      window.clearTimeout(fallback);
    };

    if (!voiceEnabled || !("speechSynthesis" in window)) {
      const readingTime = Math.max(7000, message.split(/\s+/).length * 480);
      fallback = window.setTimeout(finish, readingTime);
      return () => window.clearTimeout(fallback);
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    const voice = dutchVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? "nl-NL";
    utterance.rate = 0.96;
    utterance.pitch = 1.02;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = finish;
    utterance.onerror = () => {
      setSpeaking(false);
      fallback = window.setTimeout(finish, Math.max(5000, message.split(/\s+/).length * 420));
    };
    activeUtterance.current = utterance;
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
    // Sommige browsers leveren geen stem of eind-event; de tekst blijft dan lang genoeg leesbaar.
    fallback = window.setTimeout(finish, Math.max(12000, message.split(/\s+/).length * 800));

    return () => {
      window.clearTimeout(fallback);
      if (activeUtterance.current === utterance) {
        activeUtterance.current = null;
        window.speechSynthesis.cancel();
      }
    };
  }, [message, replay, voiceEnabled]);

  // Slimme plek: thuis rechtsonder, en alleen wegzwemmen als hij of zijn tekstwolk daar iets bedekt.
  const bubbleShown = visible && showBubble;
  useEffect(() => {
    const node = guide.current;
    if (!node) return;
    const desktop = window.matchMedia("(min-width: 768px)");
    let timer = 0;
    let swim = 0;
    const place = () => {
      obstacles.current = collectObstacles(node);
      if (featured) return;
      if (!desktop.matches) {
        delete node.dataset["placed"];
        delete node.dataset["swim"];
        delete node.dataset["bubble"];
        return;
      }
      const header = document.querySelector("header")?.getBoundingClientRect();
      const band = wide ? window.innerWidth : Math.min(window.innerWidth, 1760);
      const edge = (window.innerWidth - band) / 2;
      const area = {
        left: edge + 24,
        right: window.innerWidth - edge - 24,
        top: Math.max(0, header?.bottom ?? 0) + 12,
        bottom: window.innerHeight - 24,
      };
      const speech = node.querySelector<HTMLElement>(".ixo-bubble");
      const spot = chooseIxoPlacement({
        area,
        ixo: { width: node.offsetWidth, height: node.offsetHeight },
        bubble: speech ? { width: speech.offsetWidth, height: speech.offsetHeight } : null,
        obstacles: obstacles.current,
      });
      const x = `${Math.round(spot.x)}px`;
      const y = `${Math.round(spot.y)}px`;
      if (node.style.getPropertyValue("--ixo-x") !== x || node.style.getPropertyValue("--ixo-y") !== y) {
        node.style.setProperty("--ixo-x", x);
        node.style.setProperty("--ixo-y", y);
        // Een nieuwe plek begint zonder cursorverschuiving van de oude plek.
        settleDrift.current?.();
      }
      if (speech) node.dataset["bubble"] = spot.bubble;
      node.dataset["placed"] = "true";
      if (!node.dataset["swim"] && !swim) {
        // De eerste plek verschijnt direct; daarna zwemt iXo naar een nieuwe plek.
        swim = window.requestAnimationFrame(() => { swim = window.requestAnimationFrame(() => { swim = 0; node.dataset["swim"] = "true"; }); });
      }
    };
    const soon = (delay: number) => { window.clearTimeout(timer); timer = window.setTimeout(place, delay); };
    const onResize = () => soon(80);
    // Scrollen schuift de inhoud onder iXo door: eerst terug naar zijn eigen plek, dan opnieuw kijken.
    const onScroll = () => { settleDrift.current?.(); soon(160); };
    place();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    // Pop-ups, kaarten en nieuwe schermen veranderen wat er in beeld staat.
    const changes = new MutationObserver((records) => {
      if (records.some((record) => !node.contains(record.target))) soon(120);
    });
    changes.observe(document.body, { childList: true, subtree: true });
    const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => soon(80));
    sizes?.observe(node);
    const main = document.querySelector("main");
    if (main) sizes?.observe(main);
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(swim);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, { capture: true });
      changes.disconnect();
      sizes?.disconnect();
    };
  }, [featured, wide, message, bubbleShown]);

  const repeat = () => setReplay((value) => value + 1);

  const togglePlayback = () => {
    if (!voiceEnabled) { onVoiceEnabledChange(true); return; }
    if (paused) { window.speechSynthesis?.resume(); setPaused(false); }
    else if (speaking) { window.speechSynthesis?.pause(); setPaused(true); }
    else repeat();
  };

  const toggleSound = () => {
    onVoiceEnabledChange(!voiceEnabled);
    if (voiceEnabled) {
      window.speechSynthesis?.cancel();
      setSpeaking(false);
      setVisible(false);
    }
  };

  return (
    <div ref={guide} className={`ixo-guide ${featured ? "ixo-featured" : ""} ${mood === "sad" ? "ixo-sad" : ""} ${reducedMotion ? "ixo-reduced-motion" : ""}`}>
      {visible && showBubble && (
        <div className="ixo-bubble" role="status" aria-live="polite" aria-atomic="true">
          <span className="mb-1 block font-display text-xs font-bold uppercase tracking-widest text-primary">iXo · jouw gids</span>
          {message}
          <button type="button" onClick={() => setVisible(false)} aria-label="Sluit de uitleg van iXo" className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full text-xs font-bold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">✕</button>
        </div>
      )}
      <div className="ixo-drift">
        <div className="ixo-slump">
        <div className="ixo-swimmer">
        <button type="button" onClick={repeat} className="ixo-character pointer-events-auto relative block w-full cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring" aria-label="Laat iXo dit opnieuw vertellen">
          <img src={ixoStill.url} alt="" width={260} height={368} fetchPriority="high" className="h-auto w-full select-none" draggable={false} />
          <svg className="ixo-eyes" viewBox="0 0 260 368" aria-hidden="true">
            <circle cx="108" cy="83" r="8.5" fill="#CD6FA3" />
            <circle cx="151" cy="83" r="8.5" fill="#CD6FA3" />
            <g className="ixo-pupil-shift">
              <g ref={pupils} className="ixo-pupils" fill="#424347">
                <circle cx="108" cy="83" r="4.5" />
                <circle cx="151" cy="83" r="4.5" />
                <g fill="white" opacity="0.7">
                  <circle cx="106" cy="81" r="1.1" />
                  <circle cx="149" cy="81" r="1.1" />
                </g>
              </g>
            </g>
            {/* Verdrietige blik: hangende oogleden met de buitenhoek naar beneden, een lagere pupil en een traan. */}
            <g className="ixo-sad-eyes">
              <path d="M99 68 L117 68 L117 76 L99 82 Z" fill="#D66BA6" />
              <path d="M143 68 L161 68 L161 82 L143 76 Z" fill="#D66BA6" />
              <path d="M99 82 L117 76" stroke="#7E3562" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M143 76 L161 82" stroke="#7E3562" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M101 89 C96 96 96 102 101 103 C106 102 106 96 101 89 Z" fill="#8FD3E8" />
            </g>
          </svg>
        </button>
        </div>
        </div>
      </div>
      {!featured && <div className="absolute -bottom-1 right-0 flex gap-1">
        <AudioButton onClick={togglePlayback} icon={speaking && !paused ? "pause" : "play"}
          aria-label={speaking && !paused ? "Pauzeer iXo" : "Speel de uitleg van iXo af"} />
        <AudioButton onClick={toggleSound} icon={voiceEnabled ? "sound" : "muted"}
          aria-label={voiceEnabled ? "Zet de stem van iXo uit" : "Zet de stem van iXo aan"} aria-pressed={voiceEnabled} />
      </div>}
    </div>
  );
}
