// Fictieve voorbeeldcontent — eenvoudig te vervangen door echte iXperium-labs en beelden.
import type { LucideIcon } from "lucide-react";
import ushapeSky from "@/assets/u-shape-lab-360-vernieuwd.jpg.asset.json";
import { Armchair, Bot, BrainCircuit, Building2, Cog, Cpu, FlaskConical, Headset, Layers, Package, Printer, Smartphone, Stethoscope, UtensilsCrossed } from "lucide-react";

export type TechId = "robotica" | "ai" | "vr" | "ar" | "3dprint" | "twin";
export type LabId = "robotics" | "xr" | "ushape" | "data";

export interface Answers {
  company: string;
  sector: string;
  products: string;
  challenge: string;
  techs: TechId[];
}

export const emptyAnswers: Answers = { company: "", sector: "", products: "", challenge: "", techs: [] };

// Doelgroep: uitsluitend bedrijven in de maakindustrie.
export const sectors = [
  { id: "metaal", label: "Metaal & machinebouw", icon: Cog, noun: "de werkplaats" },
  { id: "kunststof", label: "Kunststof & rubber", icon: FlaskConical, noun: "de spuitgietafdeling" },
  { id: "hout", label: "Hout & meubels", icon: Armchair, noun: "de meubelmakerij" },
  { id: "food", label: "Voedingsmiddelen", icon: UtensilsCrossed, noun: "de productielijn" },
  { id: "elektronica", label: "Elektronica & hightech", icon: Cpu, noun: "de assemblagelijn" },
  { id: "medisch", label: "Medische hulpmiddelen", icon: Stethoscope, noun: "de cleanroom" },
  { id: "verpakking", label: "Papier & verpakking", icon: Package, noun: "de verpakkingslijn" },
  { id: "bouwmat", label: "Bouwmaterialen & installaties", icon: Building2, noun: "de prefab-fabriek" },
]

// Thema's om een vrij ingetypte uitdaging aan labs te koppelen (op trefwoord).
export const challenges = [
  { id: "personeel", label: "personeel", words: ["personeel", "mensen", "tekort", "handwerk", "repetitie", "zwaar", "automatiser"], labs: ["robotics", "data"] as LabId[] },
  { id: "opleiden", label: "opleiden", words: ["opleid", "training", "onboard", "leren", "kennis", "veilig", "instructie"], labs: ["xr", "data"] as LabId[] },
  { id: "innovatie", label: "nieuwe producten", words: ["product", "prototype", "ontwerp", "innov", "ontwikkel", "test"], labs: ["ushape", "xr"] as LabId[] },
  { id: "efficientie", label: "efficiëntie", words: ["effici", "verspilling", "kosten", "planning", "storing", "onderhoud", "kwaliteit", "data", "afkeur"], labs: ["data", "robotics"] as LabId[] },
  { id: "klant", label: "klantbeleving", words: ["klant", "verkoop", "marketing", "showroom", "beleving"], labs: ["xr", "ushape"] as LabId[] },
  { id: "duurzaam", label: "duurzaamheid", words: ["duurzaam", "energie", "co2", "materiaal", "circulair", "afval"], labs: ["data", "ushape"] as LabId[] },
];

/** Zoekt het thema dat het best past bij een vrij ingetypte uitdaging. */
export function matchChallenge(text: string) {
  const t = text.toLowerCase();
  return challenges.find((c) => c.id === t || c.words.some((w) => t.includes(w)));
}

export const techs: { id: TechId; label: string; icon: LucideIcon; lab: LabId; desc: string }[] = [
  { id: "robotica", label: "Robotica", icon: Bot, lab: "robotics", desc: "Robots en cobots nemen zwaar, saai of precies werk over. Handig bij personeelstekort en voor constante kwaliteit." },
  { id: "ai", label: "AI", icon: BrainCircuit, lab: "data", desc: "Software die leert van jullie data. Denk aan storingen voorspellen, fouten herkennen of slimmer plannen." },
  { id: "vr", label: "Virtual Reality", icon: Headset, lab: "xr", desc: "Met een VR-bril stap je in een nagebootste omgeving. Ideaal om veilig te trainen of een product te tonen dat nog niet bestaat." },
  { id: "ar", label: "Augmented Reality", icon: Smartphone, lab: "xr", desc: "Digitale informatie verschijnt over de echte wereld, via tablet of bril. Bijvoorbeeld stap-voor-stap instructies bij een machine." },
  { id: "3dprint", label: "3D-printen", icon: Printer, lab: "ushape", desc: "Een digitaal ontwerp laag voor laag printen. Zo maak je snel en goedkoop prototypes, mallen of reserveonderdelen." },
  { id: "twin", label: "Digital twins", icon: Layers, lab: "data", desc: "Een digitale kopie van je machine, lijn of fabriek. Je test veranderingen eerst virtueel, zonder risico op de werkvloer." },
];

export interface Hotspot {
  id: string;
  yaw: number; // graden, 0 = recht vooruit
  pitch: number;
  title: string;
  tech: string;
  what: string;
  apply: (a: Answers, noun: string) => string;
  example: string;
  /** Geschatte implementatiekosten (indicatief). */
  cost: string;
  /** Geschatte implementatietijd (indicatief). */
  time: string;
}

export interface Lab {
  id: LabId;
  name: string;
  tagline: string;
  pano: string;
  color: "ix-purple" | "ix-cyan" | "ix-yellow" | "ix-pink";
  hex: string;
  hotspots: Hotspot[];
}

const who = (a: Answers) => a.company || "jouw organisatie";
const prod = (a: Answers) => a.products || "jullie producten";

export const labs: Lab[] = [
  {
    id: "robotics", name: "Robotica Lab", tagline: "Cobots die naast je mensen werken", pano: "/panos/robotics.jpg",
    color: "ix-purple", hex: "#60318F",
    hotspots: [
      { id: "cobot", yaw: -55, pitch: -8, title: "Collaboratieve robotarm", tech: "Robotica",
        what: "Een cobot die veilig naast mensen werkt en binnen een uur een nieuwe taak leert.",
        apply: (a, n) => `In ${n} van ${who(a)} kan een cobot repetitieve handelingen rond ${prod(a)} overnemen, zodat medewerkers zich richten op vakmanschap.`,
        example: "Fictief: een meubelmaker liet een cobot schuren en won 12 uur per week.", cost: "€ 25.000 – € 60.000", time: "3 – 6 maanden" },
      { id: "vision", yaw: 50, pitch: -6, title: "Robot met camera-vision", tech: "Robotica + AI",
        what: "Camera's laten de robot onderdelen herkennen en kwaliteit controleren.",
        apply: (a) => `Automatische kwaliteitscontrole van ${prod(a)}: afwijkingen worden gespot voordat ze bij de klant zijn.`,
        example: "Fictief: een voedselproducent halveerde afkeur met een vision-check.", cost: "€ 15.000 – € 50.000", time: "2 – 4 maanden" },
      { id: "learn", yaw: 0, pitch: 2, title: "Leer- en ontwerpplein", tech: "Co-creatie",
        what: "Hier ontwerp je samen met studenten en onderzoekers je eerste robot-proof-of-concept.",
        apply: (a) => `${who(a)} kan hier in één sessie een haalbaarheidsscan laten doen met studenten van HAN en ROC.`,
        example: "Workshop van 3 uur, inclusief demonstratie op jouw eigen product.", cost: "€ 0 – € 2.500", time: "1 dag – 2 weken" },
    ],
  },
  {
    id: "xr", name: "XR Lab", tagline: "Leren en beleven in virtuele werelden", pano: "/panos/xr.jpg",
    color: "ix-pink", hex: "#D96BAE",
    hotspots: [
      { id: "vrtrain", yaw: 0, pitch: 0, title: "VR-trainingsruimte", tech: "Virtual Reality",
        what: "Oefen gevaarlijke of dure situaties veilig en eindeloos herhaalbaar.",
        apply: (a, n) => `Nieuwe collega's van ${who(a)} oefenen ${n} in VR voordat ze de echte werkvloer op gaan.`,
        example: "Fictief: een installateur verkortte onboarding van 6 naar 3 weken.", cost: "€ 10.000 – € 40.000", time: "2 – 4 maanden" },
      { id: "ar", yaw: -70, pitch: -4, title: "AR-instructies", tech: "Augmented Reality",
        what: "Digitale instructies verschijnen precies op de plek waar je werkt.",
        apply: (a) => `Monteurs zien stap-voor-stap AR-instructies bovenop ${prod(a)} — minder fouten, minder handboeken.`,
        example: "Werkt op tablet, telefoon of AR-bril.", cost: "€ 5.000 – € 30.000", time: "1 – 3 maanden" },
      { id: "showroom", yaw: 75, pitch: -2, title: "Virtuele showroom", tech: "VR / AR",
        what: "Laat klanten je product beleven voordat het bestaat.",
        apply: (a) => `Klanten van ${who(a)} lopen virtueel door of om ${prod(a)} heen en kiezen samen met jou de uitvoering.`,
        example: "Fictief: een keukenbouwer verhoogde conversie met 30%.", cost: "€ 10.000 – € 35.000", time: "2 – 3 maanden" },
    ],
  },
  {
    id: "ushape", name: "U-Shape Lab", tagline: "Smart U-shape Assembly Cell: werkstations in U-vorm voor efficiënt en flexibel assembleren", pano: ushapeSky.url,
    color: "ix-yellow", hex: "#F4E82B",
    hotspots: [
      { id: "screens", yaw: -55, pitch: -8, title: "Digitale werkinstructies", tech: "Connected werkplek",
        what: "Schermen per werkstation tonen stap-voor-stap instructies. Zo verminder je verspilling, verbeter je de kwaliteit en organiseer je de productie efficiënter.",
        apply: (a) => `${who(a)} ondersteunt elke medewerker met digitale instructies bij ${prod(a)} en ziet live waar het hapert: ${a.challenge || "efficiënter werken"}.`,
        example: "Workshop van 3 uur: we ontwerpen samen jullie ideale assemblagewerkplek.", cost: "€ 3.000 – € 20.000", time: "1 – 2 maanden" },
      { id: "ushape-robotarm", yaw: 0, pitch: 2, title: "Robotarm", tech: "Robotica",
        what: "Een robotarm in de U-cel helpt bij zware of nauwkeurige taken, naast de medewerkers aan de werkstations.",
        apply: (a) => `Laat een robotarm het zware tilwerk of de precieze handelingen bij ${prod(a)} overnemen, zodat medewerkers van ${who(a)} zich op de assemblage richten.`,
        example: "Fictief: een elektronicabedrijf liet een robotarm schroeven en halveerde de afkeur.", cost: "€ 25.000 – € 60.000", time: "3 – 6 maanden" },
      { id: "ushape-twin", yaw: 55, pitch: -6, title: "Digital Twin", tech: "Digital twin",
        what: "Een digitale kopie van de assemblagecel. Je simuleert productieplanningen, wachttijden, materiaalstromen en werkverdeling, en vergelijkt scenario's voordat je iets op de vloer verandert.",
        apply: (a, n) => `Simuleer hoe ${who(a)} ${prod(a)} in ${n} assembleert: waar ontstaan wachttijden, hoe lopen materialen en hoe verdeel je het werk het slimst?`,
        example: "Fictief: een machinebouwer vergeleek 12 planningsscenario's digitaal en verkortte de doorlooptijd met 20%.", cost: "€ 10.000 – € 50.000", time: "2 – 6 maanden" },
    ],
  },
  {
    id: "data", name: "AI & Digital Twin Lab", tagline: "Slim beslissen met data", pano: "/panos/data.jpg",
    color: "ix-cyan", hex: "#40B9E8",
    hotspots: [
      { id: "twin", yaw: 0, pitch: 4, title: "Digital twin-wand", tech: "Digital twins",
        what: "Een live digitale kopie van een fabriek, gebouw of proces.",
        apply: (a, n) => `Simuleer veranderingen in ${n} van ${who(a)} digitaal voordat je één euro investeert.`,
        example: "Fictief: een logistiek centrum testte 40 layouts virtueel.", cost: "€ 20.000 – € 100.000", time: "3 – 9 maanden" },
      { id: "ai", yaw: 62, pitch: 2, title: "AI-inzichten", tech: "Artificial Intelligence",
        what: "Voorspellend onderhoud, anomaliedetectie en slimme planning.",
        apply: (a) => `AI voorspelt pieken en storingen rond ${prod(a)} — en helpt bij: ${a.challenge || "efficiënter werken"}.`,
        example: "We starten met jullie eigen data in een veilige sandbox.", cost: "€ 10.000 – € 50.000", time: "2 – 6 maanden" },
      { id: "iot", yaw: -68, pitch: -10, title: "Sensoren & IoT", tech: "IoT",
        what: "Kleine sensoren die alles meten: temperatuur, trilling, energie.",
        apply: (a) => `Meet energieverbruik en gebruik bij ${who(a)} en maak duurzaamheid zichtbaar.`,
        example: "Starterskit met 10 sensoren, binnen een week live.", cost: "€ 1.500 – € 10.000", time: "1 – 4 weken" },
    ],
  },
];

export const sectorNoun = (id: string) => sectors.find((s) => s.id === id)?.noun ?? "de productie";
export const sectorLabel = (id: string) => sectors.find((s) => s.id === id)?.label ?? id;
export const challengeLabel = (text: string) => text;

const workThemes: { lab: LabId; label: string; words: string[] }[] = [
  { lab: "robotics", label: "assemblage en machinebouw", words: ["assemblage", "machine", "metaal", "laswerk", "onderdeel"] },
  { lab: "xr", label: "leren, monteren en onderhouden", words: ["opleiding", "training", "montage", "installatie", "onderhoud"] },
  { lab: "ushape", label: "ontwerp en prototyping", words: ["prototype", "ontwerp", "3d", "meubel"] },
  { lab: "data", label: "data, energie en kwaliteit", words: ["data", "sensor", "energie", "kwaliteit"] },
];

/** Rangschikt labs op basis van werkzaamheden, gekozen technologieën en uitdaging. */
export function buildRoute(a: Answers): { lab: Lab; score: number; reasons: string[] }[] {
  return labs
    .map((lab) => {
      let score = 1;
      const reasons: string[] = [];
      const work = a.products.toLowerCase();
      const workTheme = workThemes.find((theme) => theme.lab === lab.id && theme.words.some((word) => work.includes(word)));
      if (workTheme) { score += 1; reasons.push(`Past bij jullie werkzaamheden (${workTheme.label})`); }
      const t = techs.filter((x) => a.techs.includes(x.id) && x.lab === lab.id);
      if (t.length) { score += 3 * t.length; reasons.push(`Interesse in ${t.map((x) => x.label).join(" & ")}`); }
      const c = matchChallenge(a.challenge);
      if (c) {
        const idx = c.labs.indexOf(lab.id);
        if (idx >= 0) { score += idx === 0 ? 4 : 2; reasons.push(`Past bij jullie uitdaging (${c.label})`); }
      }
      if (!reasons.length) reasons.push("Verrassend perspectief voor jullie organisatie");
      return { lab, score, reasons };
    })
    .sort((x, y) => y.score - x.score);
}
