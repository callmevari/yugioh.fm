import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { TerrainGuide } from "@/components/mechanics/TerrainGuide";

export const metadata: Metadata = pageMeta("/mechanics/terrain/", "Terrenos", "Terrenos de Forbidden Memories: qué tipos de monstruo suben o bajan 500 de ATK y DEF en Forest, Wasteland, Mountain, Sogen, Umi y Yami.");

export default function TerrainPage() {
  return <TerrainGuide />;
}
