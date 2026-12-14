import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import ixoAnimation from "@/assets/ixo-swim.webp.asset.json";

export type IxoCorner = "left-top" | "right-top" | "left-bottom" | "right-bottom";

const corners: IxoCorner[] = ["left-bottom", "right-bottom", "right-top", "left-top"];

function dutchVoice() {
  const voices = window.speechSynthesis.getVoices();
  return voices.find((voice) => voice.lang.toLowerCase() === "nl-nl")
    ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("nl"));
}

/** Persoonlijke gids met opt-in Nederlandse spraak, leesbare ballon en rustige zwembeweging. */
export function IxoGuide({ message, home = "right-bottom", voiceEnabled, onVoiceEnabledChange, showBubble = true, featured = false }: {
  message: string;
  home?: IxoCorner;
  voiceEnabled: boolean;
  onVoiceEnabledChange: (enabled: boolean) => void;
  showBubble?: boolean;
  featured?: boolean;
}) {
  const [visible, setVisible] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [replay, setReplay] = useState(0);
  const [corner, setCorner] = useState<IxoCorner>(home);
  const [reducedMotion, setReducedMotion] = useState(false);
  const activeUtterance = useRef<SpeechSynthesisUtterance | null>(null);
  const guide = useRef<HTMLDivElement>(null);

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
    setCorner(home);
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

  useEffect(() => {
    if (featured || visible || speaking || reducedMotion) return;
    let interval = 0;
    const move = () => setCorner((current) => corners[(corners.indexOf(current) + 1) % corners.length]!);
    const first = window.setTimeout(() => {
      move();
      interval = window.setInterval(move, 18000);
    }, 5000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, [featured, visible, speaking, reducedMotion]);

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
    <div ref={guide} className={`ixo-guide ${featured ? "ixo-featured" : `ixo-${corner}`} ${reducedMotion ? "ixo-reduced-motion" : ""}`} data-corner={corner}>
      {visible && showBubble && (
        <div className={`ixo-bubble ixo-bubble-${vertical} ixo-bubble-${horizontal}`} role="status" aria-live="polite" aria-atomic="true">
          <span className="mb-1 block font-display text-xs font-bold uppercase tracking-widest text-primary">iXo · jouw gids</span>
          {message}
        </div>
      )}
      <div className="ixo-swimmer">
        <button type="button" onClick={repeat} className="pointer-events-auto block w-full cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring" aria-label="Laat iXo dit opnieuw vertellen">
          <img src={ixoAnimation.url} alt="" fetchPriority={featured ? "high" : "auto"} className="h-auto w-full select-none" draggable={false} />
        </button>
      </div>
      {!featured && <button type="button" onClick={toggleSound} aria-label={voiceEnabled ? "Zet de stem van iXo uit" : "Zet de stem van iXo aan"} aria-pressed={voiceEnabled}
        className="pointer-events-auto absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-primary bg-card text-primary shadow-soft transition hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
        {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>}
    </div>
  );
}
