import Link from "next/link";
import { BadgeCheck, FileText, Pencil } from "lucide-react";
import type { z } from "zod";

import { CandidatePageHeader } from "@/components/candidate/page-header";
import { ProfileRecruiterPreview } from "@/components/candidate/profile-recruiter-preview";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateDouala } from "@/lib/format";
import type { candidateProfileResponseSchema } from "@/schemas/candidate";
import type { TalentFull, TalentLimited } from "@/schemas/talent";
import { availabilityLabelFr, mobilityScopeLabelFr } from "@/server/services/candidate-labels";

type CandidateProfile = z.infer<typeof candidateProfileResponseSchema>;

const OPPORTUNITY_LABELS: Record<CandidateProfile["opportunityTypes"][number], string> = {
  EMPLOYMENT: "Emploi",
  MISSION: "Mission",
  CONSULTING: "Conseil",
  PROJECT: "Projet",
  FREELANCE: "Freelance",
  PARTNERSHIP: "Partenariat",
};

const LANGUAGE_LEVEL_LABELS: Record<CandidateProfile["languages"][number]["level"], string> = {
  BASIC: "Notions",
  INTERMEDIATE: "Intermédiaire",
  FLUENT: "Courant",
  NATIVE: "Langue maternelle",
};

const CV_VISIBILITY_LABELS: Record<CandidateProfile["cvVisibility"], string> = {
  HIDDEN: "CV masqué",
  PREMIUM_RECRUITERS: "CV visible aux recruteurs Premium",
  ON_ACCEPTED_CONTACT: "CV après acceptation d'un contact",
};

const BADGE_LABELS: Record<CandidateProfile["badges"][number]["kind"], string> = {
  IDENTITY: "Identité",
  DIPLOMA: "Diplôme",
  CERTIFICATION: "Certification",
  EXPERIENCE: "Expérience",
};

function initials(firstName: string, lastName: string): string {
  const a = firstName.trim()[0] ?? "";
  const b = lastName.trim()[0] ?? "";
  return `${a}${b}`.toUpperCase() || "?";
}

function availabilityShort(value: CandidateProfile["availability"]): string {
  switch (value) {
    case "IMMEDIATE":
      return "Immédiate";
    case "NOTICE":
      return "Préavis";
    case "UNAVAILABLE":
      return "Indisponible";
    default:
      return "À préciser";
  }
}

function monthYear(iso: string | null): string | null {
  if (!iso) return null;
  return formatDateDouala(iso, { month: "short", year: "numeric" });
}

type ProfileViewProps = {
  profile: CandidateProfile;
  previewLimited: TalentLimited;
  previewFull: TalentFull;
};

export function CandidateProfileView({ profile, previewLimited, previewFull }: ProfileViewProps) {
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const verifiedKinds = profile.badges.map((b) => BADGE_LABELS[b.kind]);
  const verifiedLabel =
    verifiedKinds.length > 0
      ? `${verifiedKinds.join(" & ")} vérifié${verifiedKinds.length > 1 ? "s" : ""}`
      : null;

  const mobilityLine = [
    profile.mobilityCountries.map((c) => c.nameFr).join(", ") ||
      `Mobilité ${mobilityScopeLabelFr(profile.mobilityScope)}`,
    profile.opportunityTypes.map((t) => OPPORTUNITY_LABELS[t]).join(", "),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex w-full flex-col gap-4 md:gap-5">
      <CandidatePageHeader
        eyebrow="Espace candidat"
        title="Mon profil"
        description="Votre vitrine professionnelle, visible selon vos règles de confidentialité."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-4">
          <article className="border-outline-variant bg-surface-container-lowest flex flex-col gap-4 rounded-xl border p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <Avatar size="lg" className="border-primary size-16 border-2">
                {profile.photoUrl ? (
                  <AvatarImage src={profile.photoUrl} alt={`Photo de ${fullName}`} />
                ) : null}
                <AvatarFallback className="bg-primary-container text-on-primary-container text-base">
                  {initials(profile.firstName, profile.lastName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <h2 className="font-heading text-on-surface text-xl font-bold">{fullName}</h2>
                {profile.headline ? (
                  <p className="text-on-surface-variant text-sm">{profile.headline}</p>
                ) : (
                  <p className="text-on-surface-variant text-sm">
                    Titre professionnel à renseigner
                  </p>
                )}
                {verifiedLabel ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="verified" className="gap-1">
                      <BadgeCheck className="size-3.5" aria-hidden />
                      {verifiedLabel}
                    </Badge>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="border-outline-variant grid grid-cols-3 gap-2 border-t pt-4 text-center">
              <div>
                <p className="font-heading text-on-surface text-base font-semibold tabular-nums">
                  {profile.yearsExperience}&nbsp;ans
                </p>
                <p className="text-on-surface-variant text-xs">Expérience</p>
              </div>
              <div>
                <p className="font-heading text-on-surface text-base font-semibold">
                  {profile.city?.nameFr ?? "—"}
                </p>
                <p className="text-on-surface-variant text-xs">Résidence</p>
              </div>
              <div>
                <p className="font-heading text-tertiary text-base font-semibold">
                  {availabilityShort(profile.availability)}
                </p>
                <p className="text-on-surface-variant text-xs">Disponibilité</p>
              </div>
            </div>

            <Button asChild variant="secondary" className="w-full">
              <Link href="/espace-candidat/profil/modifier">
                <Pencil className="size-4" aria-hidden />
                Modifier mon profil
              </Link>
            </Button>
          </article>

          <section className="border-outline-variant bg-surface-container-lowest flex flex-col gap-3 rounded-xl border p-4">
            <h3 className="font-heading text-on-surface text-base font-semibold">
              CV &amp; Confidentialité
            </h3>
            {profile.cv ? (
              <div className="border-outline-variant bg-surface-container-low flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="text-error size-6 shrink-0" aria-hidden />
                  <div className="min-w-0">
                    <p className="text-on-surface truncate text-sm font-semibold">
                      {profile.cv.fileName}
                    </p>
                    <p className="text-on-surface-variant text-xs">{profile.cv.uploadedAtLabel}</p>
                  </div>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/espace-candidat/profil/modifier">Remplacer</Link>
                </Button>
              </div>
            ) : (
              <div className="border-outline-variant text-on-surface-variant rounded-md border border-dashed px-3 py-4 text-sm">
                Aucun CV téléversé.{" "}
                <Link
                  href="/espace-candidat/profil/modifier"
                  className="text-primary font-semibold hover:underline"
                >
                  Ajouter un CV PDF
                </Link>
              </div>
            )}
            <div>
              <p className="text-on-surface text-sm font-semibold">
                {CV_VISIBILITY_LABELS[profile.cvVisibility]}
              </p>
              <p className="text-on-surface-variant text-xs">
                Vos coordonnées restent masquées sans accord
              </p>
              <p className="text-on-surface-variant mt-1 text-xs">
                Disponibilité : {availabilityLabelFr(profile.availability)}
              </p>
            </div>
          </section>

          <section className="border-outline-variant bg-surface-container-lowest flex flex-col gap-2 rounded-xl border p-4">
            <h3 className="font-heading text-on-surface text-base font-semibold">
              Mobilité &amp; Opportunités
            </h3>
            <p className="text-on-surface-variant text-sm">{mobilityLine}</p>
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <section className="border-outline-variant bg-surface-container-lowest flex flex-col gap-3 rounded-xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-on-surface text-base font-semibold">
                Expertise &amp; Compétences
              </h3>
              {profile.primaryDomain ? (
                <span className="text-primary font-mono text-xs font-semibold tabular-nums">
                  {profile.primaryDomain.code} · {profile.primaryDomain.nameFr}
                </span>
              ) : null}
            </div>
            {profile.summary ? (
              <p className="text-on-surface-variant text-sm text-pretty">{profile.summary}</p>
            ) : (
              <p className="text-on-surface-variant text-sm">
                Ajoutez un résumé pour présenter votre expertise.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {profile.skills.length === 0 && profile.languages.length === 0 ? (
                <p className="text-on-surface-variant text-sm">Aucune compétence renseignée.</p>
              ) : null}
              {profile.skills.map((skill) => (
                <Badge key={skill.id} variant={skill.isTop ? "reviewing" : "outline"}>
                  {skill.nameFr}
                </Badge>
              ))}
              {profile.languages.length > 0 ? (
                <Badge variant="outline">
                  {profile.languages
                    .map((l) => `${l.nameFr} (${LANGUAGE_LEVEL_LABELS[l.level]})`)
                    .join(" · ")}
                </Badge>
              ) : null}
            </div>
          </section>

          <ProfileSection
            title="Expériences"
            empty="Aucune expérience pour l'instant."
            count={profile.experiences.length}
          >
            {profile.experiences.map((exp) => {
              const from = monthYear(exp.startDate);
              const to = exp.isCurrent ? "Présent" : monthYear(exp.endDate);
              return (
                <li key={exp.id} className="border-outline-variant border-b py-3 last:border-0">
                  <p className="text-on-surface font-medium">{exp.title}</p>
                  <p className="text-on-surface-variant text-sm">
                    {[exp.company, exp.location].filter(Boolean).join(" · ")}
                  </p>
                  <p className="text-on-surface-variant text-xs">
                    {[from, to].filter(Boolean).join(" – ")}
                  </p>
                  {exp.description ? (
                    <p className="text-on-surface-variant mt-1 line-clamp-3 text-sm">
                      {exp.description}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ProfileSection>

          <ProfileSection
            title="Formations"
            empty="Aucune formation pour l'instant."
            count={profile.educations.length}
          >
            {profile.educations.map((edu) => (
              <li key={edu.id} className="border-outline-variant border-b py-3 last:border-0">
                <p className="text-on-surface font-medium">{edu.degree}</p>
                <p className="text-on-surface-variant text-sm">
                  {[edu.school, edu.field].filter(Boolean).join(" · ")}
                </p>
                <p className="text-on-surface-variant text-xs">
                  {[monthYear(edu.startDate), monthYear(edu.endDate)].filter(Boolean).join(" – ")}
                </p>
              </li>
            ))}
          </ProfileSection>

          <ProfileSection
            title="Certifications"
            empty="Aucune certification pour l'instant."
            count={profile.certifications.length}
          >
            {profile.certifications.map((cert) => (
              <li key={cert.id} className="border-outline-variant border-b py-3 last:border-0">
                <p className="text-on-surface font-medium">{cert.name}</p>
                <p className="text-on-surface-variant text-sm">{cert.issuer}</p>
                <p className="text-on-surface-variant text-xs">
                  Délivrée le{" "}
                  {formatDateDouala(cert.issuedAt, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </li>
            ))}
          </ProfileSection>

          <ProfileRecruiterPreview limited={previewLimited} full={previewFull} />
        </div>
      </div>
    </div>
  );
}

function ProfileSection({
  title,
  empty,
  count,
  children,
}: {
  title: string;
  empty: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section className="border-outline-variant bg-surface-container-lowest rounded-xl border p-4">
      <h3 className="font-heading text-on-surface text-base font-semibold">{title}</h3>
      {count > 0 ? (
        <ul className="mt-1">{children}</ul>
      ) : (
        <p className="text-on-surface-variant mt-2 text-sm">{empty}</p>
      )}
    </section>
  );
}
