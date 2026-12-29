import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { Lab } from "@/components/Lab";

export const metadata: Metadata = pageMeta("/lab/", "Laboratorio", "Elegí dos cartas de Forbidden Memories y mirá qué fusión producen, sobre las 25.131 fusiones originales del juego.");

export default function LabPage() {
  return <Lab />;
}
