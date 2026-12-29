import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CardPage } from "@/components/CardPage";
import { CARDS, cardBySlug, cardPath, cardSlug, isMonster } from "@/lib/cards";
import { partnersOf, recipesFor } from "@/lib/fusions";
import { SITE_URL, pageMeta } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

/** One static page per card, so each card can be found and linked on its own. */
export function generateStaticParams() {
  return CARDS.map((c) => ({ slug: cardSlug(c) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const card = cardBySlug((await params).slug);
  if (!card) return {};
  const made = recipesFor(card.id).length, used = partnersOf(card.id).length;
  const facts = isMonster(card)
    ? card.type + " nivel " + card.level + ", ATK " + card.atk + " / DEF " + card.def
    : "carta de tipo " + card.type;
  const fusions = (made ? made + " fusiones para obtenerla" : "no se obtiene por fusión") + (used ? " y " + used + " fusiones donde sirve de material" : "");
  return pageMeta(
    cardPath(card),
    card.name + ": fusiones, ATK y DEF",
    card.name + " en Yu-Gi-Oh! Forbidden Memories (PS1): " + facts + ". " + fusions[0].toUpperCase() + fusions.slice(1) + ", estrellas guardianas, terrenos y equips.",
  );
}

export default async function Page({ params }: Props) {
  const card = cardBySlug((await params).slug);
  if (!card) notFound();
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Cartas", item: SITE_URL + "/cards/" },
      { "@type": "ListItem", position: 2, name: card.name, item: SITE_URL + cardPath(card) },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <CardPage id={card.id} />
    </>
  );
}
