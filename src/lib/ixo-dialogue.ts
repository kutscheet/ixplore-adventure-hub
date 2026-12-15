import { buildRoute, type Answers } from "@/lib/experience";

export const IXO_INTRODUCTION = "Welkom bij iXplore! Kies hieronder je ontdekking en of je mijn stem wilt horen.";

export const IXO_QUESTIONS = {
  company: "Wat is de naam van jouw bedrijf?",
  products: "Wat maakt of produceert jullie bedrijf? En welke werkzaamheden zijn daarbij het belangrijkst?",
  challenge: "Waar liggen op dit moment de grootste uitdagingen binnen jullie bedrijf? Denk bijvoorbeeld aan personeelstekort, productiesnelheid, kwaliteit of efficiëntie.",
  technology: "Met welke technologieën zou je graag kennismaken? Of zijn er technieken waarvan je benieuwd bent wat ze voor jullie bedrijf kunnen betekenen?",
} as const;

export const IXO_ROUTE = "Op basis van jouw antwoorden heb ik een persoonlijke ontdekkingstocht samengesteld! Ik heb een aantal technologieën geselecteerd die aansluiten bij jullie werkzaamheden en uitdagingen. Hieronder zie je alvast een overzicht van wat je kunt verwachten. Klaar om te ontdekken wat er mogelijk is?";

export const IXO_TOUR_START = "Kijk vrij rond door te slepen. Klik op een lab of technologie als je uitleg wilt.";

export const IXO_DISCOVERY = "Zo kan deze technologie bij jouw bedrijf passen.";

export const IXO_CLOSING = "Je hebt de labs verkend. Bekijk hierna wat iXperium Smart Industries voor jouw bedrijf kan betekenen.";

const companyName = (answers: Answers) => answers.company.trim() || "jouw bedrijf";

export function stepDialogue(step: "activiteit" | "producten" | "uitdaging" | "technologie" | "route", answers: Answers) {
  if (step === "activiteit") return IXO_QUESTIONS.company;
  if (step === "producten") return `Leuk, ${companyName(answers)}! ${IXO_QUESTIONS.products}`;
  if (step === "uitdaging") return IXO_QUESTIONS.challenge;
  if (step === "technologie") return IXO_QUESTIONS.technology;

  const firstLabs = buildRoute(answers).slice(0, 2).map(({ lab }) => lab.name).join(" en ");
  return `Je persoonlijke route staat klaar. Voor ${companyName(answers)} beginnen we bij ${firstLabs}.`;
}
