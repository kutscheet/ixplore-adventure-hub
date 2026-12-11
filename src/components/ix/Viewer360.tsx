import { useEffect, useRef, useState } from "react";
import type { Lab } from "@/lib/experience";

interface Props {
  lab: Lab;
  activeId: string | null;
  visited: string[];
  onHotspot: (id: string) => void;
  /** Camera draait vloeiend naar dit punt (graden). */
  focus?: { yaw: number; pitch: number } | null;
}

const R = 5;
function place(yaw: number, pitch: number) {
  const t = (yaw * Math.PI) / 180, p = (pitch * Math.PI) / 180;
  return `${(R * Math.cos(p) * Math.sin(t)).toFixed(3)} ${(R * Math.sin(p)).toFixed(3)} ${(-R * Math.cos(p) * Math.cos(t)).toFixed(3)}`;
}

/** A-Frame 360°-viewer. A-Frame wordt pas in de browser geladen (niet tijdens SSR). */
export function Viewer360({ lab, activeId, visited, onHotspot, focus }: Props) {
  const [fade, setFade] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const cb = useRef(onHotspot);
  cb.current = onHotspot;

  useEffect(() => {
    let cancelled = false;
    import("aframe").then(() => {
      if (cancelled || !host.current) return;
      host.current.innerHTML = `
        <a-scene embedded vr-mode-ui="enabled: true" loading-screen="enabled: false" renderer="colorManagement: true" device-orientation-permission-ui="enabled: false">
          <a-sky id="ix-sky" rotation="0 -90 0"></a-sky>
          <a-entity id="ix-hotspots"></a-entity>
          <a-entity camera look-controls="reverseMouseDrag: true; touchEnabled: true" position="0 0 0"></a-entity>
          <a-entity cursor="rayOrigin: mouse; fuse: false" raycaster="objects: .ix-hot"></a-entity>
        </a-scene>`;
      const scene = host.current.querySelector("a-scene")!;
      scene.addEventListener("click", (e) => {
        const el = (e.target as HTMLElement).closest?.("[data-hid]");
        if (el) cb.current(el.getAttribute("data-hid")!);
      });
      setReady(true);
    });
    return () => {
      cancelled = true;
      if (host.current) host.current.innerHTML = "";
    };
  }, []);

  // Vloeiend draaien van de camera naar een focuspunt (gids-modus)
  useEffect(() => {
    if (!ready || !focus || !host.current) return;
    const cam = host.current.querySelector("[camera]") as any;
    const lc = cam?.components?.["look-controls"];
    if (!lc?.yawObject) return;
    const ty = (-focus.yaw * Math.PI) / 180, tp = (focus.pitch * Math.PI) / 180;
    const sy = lc.yawObject.rotation.y, sp = lc.pitchObject.rotation.x;
    let dy = ty - sy; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const t0 = performance.now(), dur = 1400;
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      lc.yawObject.rotation.y = sy + dy * e;
      lc.pitchObject.rotation.x = sp + (tp - sp) * e;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [ready, focus?.yaw, focus?.pitch, lab.id]);

  // Overgang bij wisselen van lab
  useEffect(() => {
    if (!ready) return;
    setFade(true);
    const t = setTimeout(() => setFade(false), 700);
    return () => clearTimeout(t);
  }, [lab.id, ready]);

  // Van bron wisselen op een bestaande bol laat A-Frame soms de oude textuur
  // tonen, dus voor elk lab een verse bol met de eigen panoramafoto.
  useEffect(() => {
    if (!ready || !host.current) return;
    const scene = host.current.querySelector("a-scene");
    if (!scene) return;
    const old = scene.querySelector("#ix-sky");
    const sky = document.createElement("a-sky");
    sky.id = "ix-sky";
    sky.setAttribute("rotation", "0 -90 0");
    sky.setAttribute("src", lab.pano);
    scene.insertBefore(sky, scene.firstChild);
    old?.remove();
  }, [ready, lab.pano]);

  useEffect(() => {
    if (!ready || !host.current) return;
    const group = host.current.querySelector("#ix-hotspots")!;
    group.innerHTML = lab.hotspots
      .map((h, i) => {
        const on = h.id === activeId;
        const seen = visited.includes(`${lab.id}:${h.id}`);
        const fill = on ? "#F4E82B" : seen ? "#40B9E8" : lab.hex === "#F4E82B" ? "#60318F" : lab.hex;
        const txt = on || fill === "#40B9E8" ? "#2b1340" : "#FFFFFF";
        return `<a-entity data-hid="${h.id}" position="${place(h.yaw, h.pitch)}" rotation="${-h.pitch} ${-h.yaw} 0">
          <a-ring class="ix-hot" data-hid="${h.id}" radius-inner="0.34" radius-outer="0.42" color="#FFFFFF" material="shader: flat; opacity: 0.9"
            animation="property: scale; from: 1 1 1; to: 1.25 1.25 1.25; dir: alternate; loop: true; dur: 900; easing: easeInOutSine"></a-ring>
          <a-circle class="ix-hot" data-hid="${h.id}" radius="0.3" color="${fill}" material="shader: flat"
            animation__hover="property: scale; to: 1.15 1.15 1.15; startEvents: mouseenter; dur: 150"
            animation__leave="property: scale; to: 1 1 1; startEvents: mouseleave; dur: 150"></a-circle>
          <a-text value="${i + 1}" align="center" color="${txt}" width="5" position="0 0 0.01"></a-text>
          <a-text value="${h.title}" align="center" color="#FFFFFF" width="3.2" position="0 -0.62 0"
            geometry="primitive: plane; width: 2.3; height: 0.32" material="color: #2b1340; opacity: 0.75; shader: flat"></a-text>
        </a-entity>`;
      })
      .join("");
  }, [ready, lab, activeId, visited]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-ix-purple-deep" data-scene-ready={ready ? "" : undefined}>
      <div ref={host} className="absolute inset-0 [&_a-scene]:h-full [&_a-scene]:w-full" />
      <div className={`pointer-events-none absolute inset-0 bg-ix-purple-deep transition-opacity duration-700 ${fade ? "opacity-100" : "opacity-0"}`} />
      {!ready && (
        <div className="absolute inset-0 grid place-items-center font-display text-2xl text-primary-foreground">
          360° omgeving laden…
        </div>
      )}
    </div>
  );
}
