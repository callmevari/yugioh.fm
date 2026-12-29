import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { Explorer } from "@/components/Explorer";

export const metadata: Metadata = pageMeta("/cards/", "Cartas", "Las 722 cartas de Yu-Gi-Oh! Forbidden Memories con ATK, DEF, tipo, estrellas guardianas, password y costo. Buscador y filtros.");

export default function CardsPage() {
  return <Explorer />;
}
