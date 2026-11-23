import { KeyRound, PackageCheck, ReceiptIndianRupee, ShieldCheck } from "lucide-react";
import { Container } from "@/components/ui/container";

const pillars = [
  {
    icon: ShieldCheck,
    title: "Lab-Certified Purity",
    description: "Verified gemological reports accompany eligible natural pieces.",
  },
  {
    icon: ReceiptIndianRupee,
    title: "GST-Inclusive Pricing",
    description: "Clear INR pricing with zero surprise additions at checkout.",
  },
  {
    icon: PackageCheck,
    title: "Insured Dispatch",
    description: "Tamper-evident packaging with reliable AWB shipment tracking.",
  },
  {
    icon: KeyRound,
    title: "Frictionless Email OTP",
    description: "Passwordless sign-in with secure session protection and invoices.",
  },
] as const;

export function ValuePillars() {
  return (
    <section
      aria-label="Storefront assurances"
      className="border-b border-border bg-surface-subtle"
    >
      <Container className="py-8 sm:py-10">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="flex items-start gap-3.5">
                <div
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-accent"
                >
                  <Icon className="size-4.5" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-sans text-sm font-semibold text-foreground">
                    {pillar.title}
                  </h2>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {pillar.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
