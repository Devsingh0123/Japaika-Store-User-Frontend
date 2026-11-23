import { Container } from "@/components/ui/container";
import { Skeleton, SkeletonText } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <Container className="py-12 lg:py-16">
      <div className="space-y-8" aria-busy="true" aria-label="Loading page">
        <div className="space-y-3">
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-4 rounded-xl border border-border bg-card p-6">
            <Skeleton className="h-32 w-full rounded-lg" />
            <SkeletonText lines={3} />
          </div>
          <div className="space-y-4 rounded-xl border border-border bg-card p-6">
            <Skeleton className="h-32 w-full rounded-lg" />
            <SkeletonText lines={3} />
          </div>
          <div className="space-y-4 rounded-xl border border-border bg-card p-6">
            <Skeleton className="h-32 w-full rounded-lg" />
            <SkeletonText lines={3} />
          </div>
        </div>
      </div>
    </Container>
  );
}
