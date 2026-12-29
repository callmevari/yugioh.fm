import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { StarsGuide } from "@/components/mechanics/StarsGuide";

export const metadata: Metadata = pageMeta("/mechanics/stars/", "Estrellas guardianas", "Cómo funcionan las estrellas guardianas en Forbidden Memories: los dos ciclos, quién vence a quién y el bono de 500.");

export default function StarsPage() {
  return <StarsGuide />;
}
