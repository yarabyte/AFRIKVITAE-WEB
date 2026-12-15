import { AvailabilityBadge } from "@/components/afrikvitae/availability-badge";
import { MatchScore } from "@/components/afrikvitae/match-score";
import { cn } from "@/lib/utils";

export type TalentCardData = {
  id: string;
  displayName: string;
  headline?: string | null;
  domainLabel?: string | null;
  locationLabel?: string | null;
  availability?: string;
  matchScore?: number | null;
  photoUrl?: string | null;
};

type TalentCardProps = {
  talent: TalentCardData;
  className?: string;
};

export function TalentCard({ talent, className }: TalentCardProps) {
  const initials = talent.displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <article
      className={cn(
        "bg-surface-container-lowest ring-outline-variant/40 flex gap-3 rounded-lg p-4 ring-1",
        className,
      )}
    >
      <div
        className="bg-primary-container font-heading text-on-primary-container flex size-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
        aria-hidden
      >
        {talent.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={talent.photoUrl} alt="" className="size-12 rounded-full object-cover" />
        ) : (
          initials
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-heading text-on-surface truncate text-base font-semibold">
            {talent.displayName}
          </h3>
          {typeof talent.matchScore === "number" ? <MatchScore score={talent.matchScore} /> : null}
        </div>
        {talent.headline ? (
          <p className="text-on-surface-variant mt-0.5 line-clamp-1 text-sm">{talent.headline}</p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {talent.domainLabel ? (
            <span className="bg-surface-container text-on-surface-variant rounded-full px-2 py-0.5 font-mono text-xs">
              {talent.domainLabel}
            </span>
          ) : null}
          {talent.availability ? <AvailabilityBadge availability={talent.availability} /> : null}
        </div>
        {talent.locationLabel ? (
          <p className="text-on-surface-variant mt-1 text-xs">{talent.locationLabel}</p>
        ) : null}
      </div>
    </article>
  );
}
