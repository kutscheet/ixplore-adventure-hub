import { buildRoute, type Answers } from "@/lib/experience";

export const IXO_INTRODUCTION = "Welkom bij iXplore! Kies hieronder je ontdekking en of je mijn stem wilt horen.";

export const IXO_QUESTIONS = {
  company: "Om te beginnen: hoe heet jouw bedrijf?",
  products: "Wat maakt of produceert jouw bedrijf? En welke werkzaamheden spelen daarbij een belangrijke rol?",
  challenge: "Waar lopen jullie momenteel tegenaan binnen het bedrijf? Denk bijvoorbeeld aan productieprocessen, personeelstekorten, efficiëntie of kwaliteitscontrole.",
  technology: "Zijn er bepaalde technologieën waar je nieuwsgierig naar bent of die je graag beter zou willen leren kennen?",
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
