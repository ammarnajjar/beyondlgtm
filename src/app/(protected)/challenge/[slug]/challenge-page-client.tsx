"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ChallengeRunner } from "@/components/ChallengeRunner";
import { queryClient } from "@/lib/query-client";
import type { Scenario } from "@/lib/scenario-types";

interface ChallengePageClientProps {
  scenario: Scenario;
}

export function ChallengePageClient({ scenario }: ChallengePageClientProps): React.JSX.Element {
  return (
    <QueryClientProvider client={queryClient}>
      <ChallengeRunner scenario={scenario} />
    </QueryClientProvider>
  );
}
