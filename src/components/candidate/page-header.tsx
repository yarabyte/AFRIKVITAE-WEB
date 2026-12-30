type CandidatePageHeaderProps = {
  eyebrow: string;
  title: string;
  description?: string;
};

export function CandidatePageHeader({ eyebrow, title, description }: CandidatePageHeaderProps) {
  return (
    <header className="flex flex-col gap-1">
      <p className="text-primary text-xs font-semibold tracking-[0.14em] uppercase">{eyebrow}</p>
      <h1 className="font-heading text-on-surface text-2xl font-bold tracking-tight md:text-[1.75rem]">
        {title}
      </h1>
      {description ? (
        <p className="text-on-surface-variant max-w-2xl text-sm leading-relaxed">{description}</p>
      ) : null}
    </header>
  );
}
