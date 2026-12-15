import { cn } from "@/lib/utils";

type MatchScoreProps = {
  score: number;
  className?: string;
};

export function MatchScore({ score, className }: MatchScoreProps) {
  return (
    <span className={cn("text-primary font-mono text-sm font-semibold tabular-nums", className)}>
      {score}&nbsp;% match
    </span>
  );
}
