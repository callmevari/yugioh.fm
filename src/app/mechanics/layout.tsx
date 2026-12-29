import { T } from "@/components/LocaleBoundary";
import { SubNav } from "@/components/mechanics/SubNav";

export default function MechanicsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold tracking-tight"><T k="mechanics.title" /></h1>
      <p className="mb-5 mt-1 text-sm text-muted">
        <T k="mechanics.intro" />
      </p>
      <SubNav />
      {children}
    </div>
  );
}
