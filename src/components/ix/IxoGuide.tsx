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

/** Persoonlijke gids met Nederlandse spraak, leesbare ballon en rustige zwembeweging. */
export function IxoGuide({ message, home = "right-bottom" }: { message: string; home?: IxoCorner }) {
  const [visible, setVisible] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [replay, setReplay] = useState(0);
  const [corner, setCorner] = useState<IxoCorner>(home);
  const [reducedMotion, setReducedMotion] = useState(false);
  const mutedRef = useRef(false);
  const activeUtterance = useRef<SpeechSynthesisUtterance | null>(null);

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

    if (mutedRef.current || !("speechSynthesis" in window)) {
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
  }, [message, replay]);

  useEffect(() => {
    if (visible || speaking || reducedMotion) return;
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
  }, [visible, speaking, reducedMotion]);

  const repeat = () => {
    if (mutedRef.current) {
      mutedRef.current = false;
      setMuted(false);
    }
    setReplay((value) => value + 1);
  };

  const toggleSound = () => {
    if (mutedRef.current) {
      mutedRef.current = false;
      setMuted(false);
      setReplay((value) => value + 1);
      return;
    }
    mutedRef.current = true;
    setMuted(true);
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    setVisible(false);
  };

  const vertical = corner.endsWith("top") ? "top" : "bottom";
  const horizontal = corner.startsWith("left") ? "left" : "right";

  return (
    <div className={`ixo-guide ixo-${corner} ${reducedMotion ? "ixo-reduced-motion" : ""}`} data-corner={corner}>
      {visible && (
        <div className={`ixo-bubble ixo-bubble-${vertical} ixo-bubble-${horizontal}`} role="status" aria-live="polite" aria-atomic="true">
          <span className="mb-1 block font-display text-xs font-bold uppercase tracking-widest text-primary">iXo · jouw gids</span>
          {message}
        </div>
      )}
      <div className="ixo-swimmer">
        <button type="button" onClick={repeat} className="pointer-events-auto block w-full cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring" aria-label="Laat iXo dit opnieuw vertellen">
          <img src={ixoAnimation.url} alt="" className="h-auto w-full select-none" draggable={false} />
        </button>
      </div>
      <button type="button" onClick={toggleSound} aria-label={muted ? "Zet de stem van iXo aan" : "Zet de stem van iXo uit"} aria-pressed={!muted}
        className="pointer-events-auto absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-primary bg-card text-primary shadow-soft transition hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring">
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>
    </div>
  );
}
