import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import ixoStill from "@/assets/ixo-still.png.asset.json";

export type IxoCorner = "left-top" | "right-top" | "left-bottom" | "right-bottom";

/** iXo's uitdrukking; "sad" laat zijn ogen hangen, een traan vallen en hem inzakken. */
export type IxoMood = "neutral" | "sad";

function dutchVoice() {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((voice) => voice.lang.toLowerCase() === "nl-nl")
    ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("nl"));
}

/** Persoonlijke gids met opt-in Nederlandse spraak, leesbare ballon en rustige zwembeweging. */
export function IxoGuide({ message, home = "right-bottom", voiceEnabled, onVoiceEnabledChange, showBubble = true, featured = false, mood = "neutral" }: {
  message: string;
  home?: IxoCorner;
  voiceEnabled: boolean;
  onVoiceEnabledChange: (enabled: boolean) => void;
  showBubble?: boolean;
  featured?: boolean;
  mood?: IxoMood;
}) {
  const [visible, setVisible] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [replay, setReplay] = useState(0);
  const corner = home;
  const [reducedMotion, setReducedMotion] = useState(false);
  const activeUtterance = useRef<SpeechSynthesisUtterance | null>(null);
  const guide = useRef<HTMLDivElement>(null);
  const pupils = useRef<SVGGElement>(null);
  // iXo never drifts over page content: keep a cached list of the text and controls around him.
  const obstacles = useRef<DOMRect[]>([]);
  useEffect(() => {
    const collect = () => {
      const nodes = document.querySelectorAll<HTMLElement>(
        "main button, main a, main h1, main h2, main h3, main p, main legend, main label",
      );
      const rects: DOMRect[] = [];
      nodes.forEach((item) => {
        if (item.closest(".ixo-guide")) return;
        const rect = item.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) rects.push(rect);
      });
      obstacles.current = rects;
    };
    collect();
    let last = 0;
    const onScroll = () => {
      if (performance.now() - last < 120) return;
      last = performance.now();
      collect();
    };
    window.addEventListener("resize", collect);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener("resize", collect);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [message]);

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
      obstacles.current.some((rect) => {
        const l = left + x;
        const t = top + y;
        return !(l + width <= rect.left || l >= rect.right || t + height <= rect.top || t >= rect.bottom);
      });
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
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !media.matches) return;
      const swimmer = node.querySelector<HTMLElement>(".ixo-swimmer");
      const bounds = (swimmer ?? node).getBoundingClientRect();
      // The measured box already contains the current drift; subtract it to reach the home corner.
      const left = bounds.left - drift.x;
      const top = bounds.top - drift.y;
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
    if (featured || !guide.current) return;
    const node = guide.current;
    const measure = () => node.style.setProperty("--ixo-height", `${node.offsetHeight}px`);
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    return () => observer.disconnect();
  }, [featured]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    setVisible(true);

    let finished = false;
    let fallback = 0;
    const finish = () => {
      if (finished) return;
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

  const repeat = () => setReplay((value) => value + 1);

  const toggleSound = () => {
    onVoiceEnabledChange(!voiceEnabled);
    if (voiceEnabled) {
      window.speechSynthesis?.cancel();
      setSpeaking(false);
      setVisible(false);
    }
  };

  const vertical = corner.endsWith("top") ? "top" : "bottom";
  const horizontal = corner.startsWith("left") ? "left" : "right";

  return (
    <div ref={guide} className={`ixo-guide ${featured ? "ixo-featured" : `ixo-${corner}`} ${mood === "sad" ? "ixo-sad" : ""} ${reducedMotion ? "ixo-reduced-motion" : ""}`} data-corner={corner}>
      {visible && showBubble && (
        <div className={`ixo-bubble ixo-bubble-${vertical} ixo-bubble-${horizontal}`} role="status" aria-live="polite" aria-atomic="true">
          <span className="mb-1 block font-display text-xs font-bold uppercase tracking-widest text-primary">iXo · jouw gids</span>
          {message}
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
      {!featured && <button type="button" onClick={toggleSound} aria-label={voiceEnabled ? "Zet de stem van iXo uit" : "Zet de stem van iXo aan"} aria-pressed={voiceEnabled}
        className="pointer-events-auto absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-primary bg-card text-primary shadow-soft transition hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
        {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>}
    </div>
  );
}
