"use client";

import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Storefront route error:", error.digest ?? error.message);
  }, [error]);

  return (
    <Container className="py-16 lg:py-24">
      <EmptyState
        icon={<AlertCircle className="size-6 text-destructive" />}
        title="Something went wrong"
        description="We could not load this section right now. Please try again in a moment."
        action={
          <Button type="button" size="lg" onClick={reset}>
            Try again
          </Button>
        }
      />
    </Container>
  );
}
