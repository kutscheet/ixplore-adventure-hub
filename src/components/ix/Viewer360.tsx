import { useEffect, useRef, useState } from "react";
import type { Lab } from "@/lib/experience";
import { PANORAMA_FILL, panoramaDimensions, panoramaPadding } from "@/lib/panorama";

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
  const cueDot = useRef<SVGCircleElement>(null);
  const cueLeft = useRef<SVGGElement>(null);
  const cueRight = useRef<SVGGElement>(null);
  const [ready, setReady] = useState(false);
  const three = useRef<any>(null);
  const [panoramaState, setPanoramaState] = useState("loading");
  const cb = useRef(onHotspot);
  cb.current = onHotspot;

  useEffect(() => {
    let cancelled = false;
    import("aframe").then(() => {
      if (cancelled || !host.current) return;
      three.current = (window as any).AFRAME.THREE;
      host.current.innerHTML = `
        <a-scene embedded vr-mode-ui="enabled: true" loading-screen="enabled: false" renderer="colorManagement: true" device-orientation-permission-ui="enabled: false">
          <a-sky id="ix-sky" color="${PANORAMA_FILL}"></a-sky>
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

  // De markeringen volgen de echte kijkrichting, nooit een eigen animatie.
  useEffect(() => {
    if (!ready || panoramaState !== "loaded") return;
    let raf = 0;
    let previousYaw: number | undefined;
    const update = () => {
      const cam = host.current?.querySelector("[camera]") as any;
      const yaw = cam?.components?.["look-controls"]?.yawObject?.rotation.y;
      if (typeof yaw === "number" && yaw !== previousYaw) {
        previousYaw = yaw;
        const angle = -yaw;
        cueDot.current?.setAttribute("cx", String(340 + 320 * Math.sin(angle)));
        cueDot.current?.setAttribute("cy", String(200 - 180 * Math.cos(angle)));
        for (const [ref, offset, direction] of [[cueLeft, -1.15, 180], [cueRight, 1.15, 0]] as const) {
          const a = angle + offset;
          const x = 340 + 320 * Math.sin(a), y = 200 - 180 * Math.cos(a);
          const tangent = Math.atan2(180 * Math.sin(a), 320 * Math.cos(a)) * 180 / Math.PI;
          ref.current?.setAttribute("transform", `translate(${x} ${y}) rotate(${tangent + direction})`);
        }
      }
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [ready, panoramaState]);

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

  // Eén eigen fotowand per ruimte. Geen foto op de achtergrondbol, en oude
  // of nog ladende foto's worden bij een wissel volledig opgeruimd.
  useEffect(() => {
    if (!ready || !host.current) return;
    const scene = host.current.querySelector("a-scene") as any;
    const THREE = three.current;
    if (!scene || !THREE) return;
    let cancelled = false;
    let mesh: any = null;
    const image = new Image();
    image.crossOrigin = "anonymous";
    setPanoramaState("loading");
    image.onload = () => {
      if (cancelled) return;
      let textureSource: HTMLImageElement | HTMLCanvasElement = image;
      if (lab.id === "ushape") {
        const padding = panoramaPadding(image.naturalWidth, image.naturalHeight);
        const canvas = document.createElement("canvas");
        canvas.width = padding.width;
        canvas.height = padding.height;
        const ctx = canvas.getContext("2d")!;
        // Alleen de opvulling wordt vervaagd; de echte foto wordt daarna
        // op de oorspronkelijke grootte scherp in het midden getekend.
        const blur = Math.round(canvas.width / 40);
        ctx.filter = `blur(${blur}px)`;
        ctx.drawImage(image, -blur * 2, -blur * 2, canvas.width + blur * 4, canvas.height + blur * 4);
        ctx.filter = "none";
        ctx.drawImage(image, 0, padding.photoY, padding.width, padding.photoHeight);
        textureSource = canvas;
      }
      const wall = panoramaDimensions(textureSource.width, textureSource.height);
      const texture = new THREE.Texture(textureSource);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      const arc = lab.id === "ushape" ? Math.PI * 2 : wall.arc;
      const geometry = new THREE.CylinderGeometry(wall.radius, wall.radius, wall.height * arc / wall.arc, 256, 1, true, 0, arc);
      geometry.scale(-1, 1, 1);
      const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.FrontSide });
      mesh = new THREE.Mesh(geometry, material);
      mesh.name = "ix-panorama";
      mesh.userData = { source: lab.pano, width: image.naturalWidth, height: image.naturalHeight };
      // De witte aansluiting ligt achter de beginrichting van de camera.
      mesh.rotation.y = 0;
      scene.object3D.add(mesh);
      setPanoramaState("loaded");
    };
    image.onerror = () => { if (!cancelled) setPanoramaState("error"); };
    image.src = lab.pano;
    return () => {
      cancelled = true;
      image.onload = null;
      image.onerror = null;
      if (mesh) {
        scene.object3D.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.map.dispose();
        mesh.material.dispose();
      }
    };
  }, [ready, lab.pano]);

  useEffect(() => {
    if (!ready || !host.current) return;
    const group = host.current.querySelector("#ix-hotspots")!;
    // A-Frame moet ieder oud punt loskoppelen voordat de nieuwe punten komen.
    // innerHTML vervangen kan oude 3D-objecten achterlaten naast hun opvolgers.
    while (group.firstChild) group.removeChild(group.firstChild);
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
    <div className="relative h-full w-full overflow-hidden bg-white" data-scene-ready={ready ? "" : undefined} data-panorama-state={panoramaState} data-panorama-source={lab.pano}>
      <div ref={host} className="absolute inset-0 [&_a-scene]:h-full [&_a-scene]:w-full" />
      <div className={`pointer-events-none absolute inset-0 bg-white transition-opacity duration-700 ${fade ? "opacity-100" : "opacity-0"}`} data-panorama-transition={fade ? "active" : "done"} />
      {ready && panoramaState === "loaded" && (
        <svg
          role="img"
          aria-label="Kijk 360 graden rond door met je muis te slepen"
          viewBox="0 0 680 200"
          className="pointer-events-none absolute -bottom-0.5 left-1/2 h-auto w-[90%] max-w-[680px] -translate-x-1/2 text-white drop-shadow-sm"
        >
          <path d="M 20 200 A 320 180 0 0 1 660 200" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <circle ref={cueDot} data-testid="look-around-dot" cx="340" cy="20" r="11" fill="currentColor" />
          <g ref={cueLeft}>
            <path d="M -12 -10 L 0 0 L -12 10" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g ref={cueRight}>
            <path d="M -12 -10 L 0 0 L -12 10" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      )}
      {(!ready || panoramaState !== "loaded") && (
        <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center font-display text-2xl text-primary">
          {panoramaState === "error" ? "Panoramafoto kon niet worden geladen." : "360° omgeving laden…"}
        </div>
      )}
    </div>
  );
}
