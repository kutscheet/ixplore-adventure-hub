import { buildRoute, techs, type Answers } from "@/lib/experience";

export const IXO_INTRODUCTION = "Welkom bij iXplore! Mijn naam is iXo en ik ben jouw gids tijdens deze ontdekkingstocht. Ik laat je graag zien welke innovatieve technologieën iXperium Smart Industries te bieden heeft en wat deze voor jouw bedrijf kunnen betekenen. Maar voordat we beginnen, wil ik jouw bedrijf wat beter leren kennen. Zo kan ik een route samenstellen die aansluit bij jouw werkzaamheden, uitdagingen en interesses. Zullen we beginnen?";

export const IXO_QUESTIONS = {
  company: "Om te beginnen: hoe heet jouw bedrijf?",
  products: "Wat maakt of produceert jouw bedrijf? En welke werkzaamheden spelen daarbij een belangrijke rol?",
  challenge: "Waar lopen jullie momenteel tegenaan binnen het bedrijf? Denk bijvoorbeeld aan productieprocessen, personeelstekorten, efficiëntie of kwaliteitscontrole.",
  technology: "Zijn er bepaalde technologieën waar je nieuwsgierig naar bent of die je graag beter zou willen leren kennen? Denk bijvoorbeeld aan robotica, kunstmatige intelligentie, VR, AR, 3D-printen of Digital Twins.",
} as const;

export const IXO_ROUTE = "Op basis van jouw antwoorden heb ik een persoonlijke ontdekkingstocht samengesteld! Ik heb een aantal technologieën geselecteerd die aansluiten bij jullie werkzaamheden en uitdagingen. Hieronder zie je alvast een overzicht van wat je kunt verwachten. Klaar om te ontdekken wat er mogelijk is?";

export const IXO_TOUR_START = "Welkom in de wereld van iXplore! Vanaf hier kun je zelf op ontdekking gaan. Bekijk de verschillende labs en ontdek welke technologieën daar worden toegepast. Wil je ergens meer over weten? Dan sta ik natuurlijk voor je klaar! Ik vertel je hoe de technologie werkt, waar deze voor wordt gebruikt en welke kansen ze kan bieden voor jouw bedrijf. Veel ontdekplezier!";

export const IXO_DISCOVERY = "Benieuwd wat deze technologie voor jouw bedrijf kan betekenen? Klik gerust verder! Ik vertel je meer over hoe het werkt, welke toepassingen er zijn en hoe andere bedrijven deze technologie kunnen inzetten.";

export const IXO_CLOSING = "En, heb je nieuwe inzichten opgedaan? Ik hoop dat je hebt ontdekt welke mogelijkheden innovatieve technologieën kunnen bieden voor jouw bedrijf. Misschien heb je zelfs al ideeën opgedaan die je verder wilt onderzoeken! Wil je weten wat iXperium Smart Industries voor jouw bedrijf kan betekenen? Op de volgende pagina kun je contact opnemen en de mogelijkheden voor een samenwerking ontdekken. Bedankt voor je bezoek en wie weet tot snel!";

const companyName = (answers: Answers) => answers.company.trim() || "jouw bedrijf";

export function stepDialogue(step: "activiteit" | "producten" | "uitdaging" | "technologie" | "route", answers: Answers) {
  if (step === "activiteit") return IXO_QUESTIONS.company;
  if (step === "producten") {
    return `Welkom, ${companyName(answers)}! Leuk dat je er bent. Ik ben benieuwd wat jullie allemaal doen! ${IXO_QUESTIONS.products}`;
  }
  if (step === "uitdaging") {
    const work = answers.products.trim();
    const personal = work ? ` Jullie werk aan ${work} helpt me om gericht mee te denken.` : "";
    return `Interessant! Zo krijg ik een steeds beter beeld van jullie bedrijf. Ik ben benieuwd welke mogelijkheden technologie hierin kan bieden!${personal} ${IXO_QUESTIONS.challenge}`;
  }
  if (step === "technologie") {
    const challenge = answers.challenge.trim();
    const personal = challenge ? ` Ik houd jullie uitdaging rond ${challenge} in gedachten bij de volgende keuzes.` : "";
    return `Dat is goed om te weten! Misschien kunnen innovatieve technologieën helpen om deze uitdaging aan te pakken. Ik ga kijken welke mogelijkheden interessant kunnen zijn voor jullie.${personal} ${IXO_QUESTIONS.technology}`;
  }

  const chosen = techs.filter((tech) => answers.techs.includes(tech.id)).map((tech) => tech.label);
  const reaction = chosen.length
    ? `Goede keuze! Dat zijn interessante technologieën. Ik laat je straks zien hoe ze werken en wat je ermee zou kunnen bereiken binnen jouw bedrijf. Jullie selectie bevat ${chosen.join(", ")}.`
    : "We verkennen een brede mix van technologieën, zodat je ontdekt welke mogelijkheden het best bij jouw bedrijf passen.";
  const firstLabs = buildRoute(answers).slice(0, 2).map(({ lab }) => lab.name).join(" en ");
  return `${reaction} ${IXO_ROUTE} Voor ${companyName(answers)} beginnen we bij ${firstLabs}.`;
}
