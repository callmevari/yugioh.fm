import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { MagicGuide } from "@/components/mechanics/MagicGuide";

export const metadata: Metadata = pageMeta("/mechanics/magic/", "Equips y magias", "Equips, magias, trampas y rituales de Forbidden Memories: qué hace cada carta y qué monstruos pueden usar cada equip.");

export default function MagicPage() {
  return <MagicGuide />;
}
