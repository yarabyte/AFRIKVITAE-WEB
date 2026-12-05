import type {
  ApplicationStatus,
  Availability,
  MobilityScope,
  OfferStatus,
  OpportunityType,
  OrgVerificationStatus,
  PrismaClient,
  SubscriptionStatus,
  UserRole,
} from "../../src/generated/prisma/client";

import { DEMO_PASSWORD, hashDemoPassword, seedId } from "./helpers";

async function upsertCredentialUser(
  prisma: PrismaClient,
  input: {
    email: string;
    name: string;
    role: UserRole;
    passwordHash: string;
  },
) {
  const userId = seedId("user", input.email);
  const accountId = seedId("acc", input.email);

  const user = await prisma.user.upsert({
    where: { email: input.email },
    create: {
      id: userId,
      name: input.name,
      email: input.email,
      emailVerified: true,
      role: input.role,
      status: "ACTIVE",
      locale: "fr",
    },
    update: {
      name: input.name,
      role: input.role,
      status: "ACTIVE",
      emailVerified: true,
      deletedAt: null,
    },
  });

  await prisma.account.upsert({
    where: { id: accountId },
    create: {
      id: accountId,
      accountId: user.id,
      providerId: "credential",
      userId: user.id,
      password: input.passwordHash,
    },
    update: {
      password: input.passwordHash,
      userId: user.id,
    },
  });

  return user;
}

const GENERATED_FIRST = [
  "Amina",
  "Boris",
  "Clarisse",
  "Dieudonné",
  "Estelle",
  "Fabrice",
  "Gisèle",
  "Hervé",
  "Inès",
  "Jacques",
  "Karen",
  "Lionel",
  "Mireille",
  "Noé",
  "Olivia",
  "Paul",
  "Raïssa",
  "Serge",
  "Thérèse",
  "Ulrich",
  "Victoire",
  "Wilfried",
  "Yannick",
  "Zoé",
  "Arielle",
  "Brice",
  "Cédric",
  "Diane",
  "Éric",
  "Flore",
];

const GENERATED_LAST = [
  "Ngono",
  "Mbarga",
  "Fotso",
  "Essomba",
  "Ndjock",
  "Biya",
  "Owona",
  "Manga",
  "Atangana",
  "Etoa",
  "Nguema",
  "Abega",
  "Mvondo",
  "Talla",
  "Kouam",
];

export async function seedDemo(prisma: PrismaClient) {
  if (process.env.NODE_ENV === "production") {
    console.info("Seed démo ignoré (NODE_ENV=production).");
    return;
  }

  const passwordHash = await hashDemoPassword();
  console.info(`Mot de passe démo : ${DEMO_PASSWORD}`);

  const cameroon = await prisma.country.findUniqueOrThrow({ where: { iso2: "CM" } });
  const coteIvoire = await prisma.country.findUniqueOrThrow({ where: { iso2: "CI" } });
  const gabon = await prisma.country.findUniqueOrThrow({ where: { iso2: "GA" } });
  const senegal = await prisma.country.findUniqueOrThrow({ where: { iso2: "SN" } });

  const douala = await prisma.city.findFirstOrThrow({
    where: { countryId: cameroon.id, nameFr: "Douala" },
  });
  const yaounde = await prisma.city.findFirstOrThrow({
    where: { countryId: cameroon.id, nameFr: "Yaoundé" },
  });
  const bafoussam = await prisma.city.findFirstOrThrow({
    where: { countryId: cameroon.id, nameFr: "Bafoussam" },
  });

  const domainBtp = await prisma.domain.findUniqueOrThrow({ where: { code: "01" } });
  const domainIa = await prisma.domain.findUniqueOrThrow({ where: { code: "03" } });
  const domainCyber = await prisma.domain.findUniqueOrThrow({ where: { code: "04" } });
  const domainFinance = await prisma.domain.findUniqueOrThrow({ where: { code: "05" } });

  const fr = await prisma.language.findUniqueOrThrow({ where: { code: "fr" } });
  const en = await prisma.language.findUniqueOrThrow({ where: { code: "en" } });

  const btpSkills = await prisma.skill.findMany({
    where: { subDomain: { domainId: domainBtp.id } },
    take: 8,
  });
  const iaSkills = await prisma.skill.findMany({
    where: { subDomain: { domainId: domainIa.id } },
    take: 8,
  });
  const cyberSkills = await prisma.skill.findMany({
    where: { subDomain: { domainId: domainCyber.id } },
    take: 8,
  });

  const admin = await upsertCredentialUser(prisma, {
    email: "admin@afrikvitae.local",
    name: "Super Admin AFRIKVITAE",
    role: "SUPER_ADMIN",
    passwordHash,
  });

  const jeanPaulUser = await upsertCredentialUser(prisma, {
    email: "jean-paul.kamga@demo.afrikvitae.local",
    name: "Jean-Paul Kamga",
    role: "CANDIDATE",
    passwordHash,
  });
  const nadineUser = await upsertCredentialUser(prisma, {
    email: "nadine.tchatchoua@demo.afrikvitae.local",
    name: "Dr. Nadine Tchatchoua",
    role: "CANDIDATE",
    passwordHash,
  });
  const ibrahimUser = await upsertCredentialUser(prisma, {
    email: "ibrahim.moussa@demo.afrikvitae.local",
    name: "Ibrahim Moussa",
    role: "CANDIDATE",
    passwordHash,
  });

  const jeanPaul = await prisma.candidateProfile.upsert({
    where: { userId: jeanPaulUser.id },
    create: {
      userId: jeanPaulUser.id,
      firstName: "Jean-Paul",
      lastName: "Kamga",
      headline: "Ingénieur Génie Civil Senior",
      primaryDomainId: domainBtp.id,
      yearsExperience: 8,
      summary:
        "Ingénieur génie civil senior spécialisé en ouvrages d'art et gestion de chantiers complexes au Cameroun et en zone CEMAC. Expérience confirmée sur routes, ponts et projets hydrauliques.",
      countryId: cameroon.id,
      cityId: douala.id,
      availability: "IMMEDIATE",
      mobilityScope: "AFRICA",
      opportunityTypes: ["EMPLOYMENT", "MISSION", "CONSULTING"],
      isActive: true,
      isSearchable: true,
      moderationStatus: "APPROVED",
      completeness: 92,
      publishedAt: new Date(),
    },
    update: {
      headline: "Ingénieur Génie Civil Senior",
      primaryDomainId: domainBtp.id,
      yearsExperience: 8,
      summary:
        "Ingénieur génie civil senior spécialisé en ouvrages d'art et gestion de chantiers complexes au Cameroun et en zone CEMAC. Expérience confirmée sur routes, ponts et projets hydrauliques.",
      countryId: cameroon.id,
      cityId: douala.id,
      availability: "IMMEDIATE",
      mobilityScope: "AFRICA",
      moderationStatus: "APPROVED",
      completeness: 92,
      isActive: true,
      isSearchable: true,
    },
  });

  const nadine = await prisma.candidateProfile.upsert({
    where: { userId: nadineUser.id },
    create: {
      userId: nadineUser.id,
      firstName: "Nadine",
      lastName: "Tchatchoua",
      headline: "Data Scientist & Architecte IA",
      primaryDomainId: domainIa.id,
      yearsExperience: 7,
      summary:
        "Data scientist et architecte IA, experte en scoring crédit, NLP et MLOps. Habituée à industrialiser des modèles pour le secteur bancaire et les fintechs africaines.",
      countryId: cameroon.id,
      cityId: yaounde.id,
      availability: "IMMEDIATE",
      mobilityScope: "INTERNATIONAL",
      opportunityTypes: ["EMPLOYMENT", "CONSULTING", "PROJECT"],
      isActive: true,
      isSearchable: true,
      moderationStatus: "APPROVED",
      completeness: 90,
      publishedAt: new Date(),
    },
    update: {
      headline: "Data Scientist & Architecte IA",
      yearsExperience: 7,
      moderationStatus: "APPROVED",
      cityId: yaounde.id,
      primaryDomainId: domainIa.id,
    },
  });

  const ibrahim = await prisma.candidateProfile.upsert({
    where: { userId: ibrahimUser.id },
    create: {
      userId: ibrahimUser.id,
      firstName: "Ibrahim",
      lastName: "Moussa",
      headline: "Consultant Cybersécurité & SOC",
      primaryDomainId: domainCyber.id,
      yearsExperience: 5,
      summary:
        "Consultant cybersécurité orienté SOC, détection d'incidents et conformité ISO 27001. Disponible sous préavis d'un mois.",
      countryId: cameroon.id,
      cityId: douala.id,
      availability: "NOTICE",
      noticePeriodDays: 30,
      mobilityScope: "NATIONAL",
      opportunityTypes: ["EMPLOYMENT", "MISSION", "CONSULTING"],
      isActive: true,
      isSearchable: true,
      moderationStatus: "APPROVED",
      completeness: 85,
      publishedAt: new Date(),
    },
    update: {
      headline: "Consultant Cybersécurité & SOC",
      yearsExperience: 5,
      availability: "NOTICE",
      noticePeriodDays: 30,
      moderationStatus: "APPROVED",
    },
  });

  async function attachSkills(candidateId: string, skills: Array<{ id: string }>) {
    for (const [index, skill] of skills.entries()) {
      await prisma.candidateSkill.upsert({
        where: { candidateId_skillId: { candidateId, skillId: skill.id } },
        create: {
          candidateId,
          skillId: skill.id,
          isTop: index < 3,
          sortOrder: index,
        },
        update: { isTop: index < 3, sortOrder: index },
      });
    }
  }

  await attachSkills(jeanPaul.id, btpSkills);
  await attachSkills(nadine.id, iaSkills);
  await attachSkills(ibrahim.id, cyberSkills);

  for (const candidateId of [jeanPaul.id, nadine.id, ibrahim.id]) {
    for (const languageId of [fr.id, en.id]) {
      await prisma.candidateLanguage.upsert({
        where: { candidateId_languageId: { candidateId, languageId } },
        create: {
          candidateId,
          languageId,
          level: languageId === fr.id ? "NATIVE" : "FLUENT",
        },
        update: {},
      });
    }
  }

  for (const countryId of [cameroon.id, coteIvoire.id, gabon.id, senegal.id]) {
    await prisma.candidateMobilityCountry.upsert({
      where: {
        candidateId_countryId: { candidateId: jeanPaul.id, countryId },
      },
      create: { candidateId: jeanPaul.id, countryId },
      update: {},
    });
  }

  await prisma.experience.deleteMany({ where: { candidateId: jeanPaul.id } });
  await prisma.experience.create({
    data: {
      candidateId: jeanPaul.id,
      title: "Ingénieur ouvrages d'art",
      company: "Sogea-Satom Cameroun",
      location: "Douala, Cameroun",
      description:
        "Conception et suivi d'exécution de ponts et ouvrages hydrauliques. Pilotage d'équipes pluridisciplinaires sur chantiers majeurs.",
      startDate: new Date("2018-03-01"),
      isCurrent: true,
    },
  });

  // 30 candidats générés
  const allDomains = await prisma.domain.findMany({ orderBy: { sortOrder: "asc" } });
  const cities = [douala, yaounde, bafoussam];
  const availabilities: Availability[] = ["IMMEDIATE", "NOTICE", "TO_DEFINE"];
  const mobilities: MobilityScope[] = ["LOCAL", "NATIONAL", "AFRICA"];

  for (let i = 0; i < 30; i++) {
    const firstName = GENERATED_FIRST[i] ?? `Candidat${i}`;
    const lastName = GENERATED_LAST[i % GENERATED_LAST.length] ?? "Demo";
    const email = `candidat${String(i + 1).padStart(2, "0")}@demo.afrikvitae.local`;
    const domain = allDomains[i % allDomains.length];
    const city = cities[i % cities.length];
    if (!domain || !city) {
      throw new Error("Référentiels domaine/ville manquants pour le seed généré.");
    }
    const years = 2 + (i % 12);
    const availability = availabilities[i % availabilities.length] ?? "TO_DEFINE";
    const mobilityScope = mobilities[i % mobilities.length] ?? "NATIONAL";
    const user = await upsertCredentialUser(prisma, {
      email,
      name: `${firstName} ${lastName}`,
      role: "CANDIDATE",
      passwordHash,
    });
    const profile = await prisma.candidateProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        firstName,
        lastName,
        headline: `Professionnel ${domain.nameFr}`,
        primaryDomainId: domain.id,
        yearsExperience: years,
        summary: `Profil généré pour les tests AFRIKVITAE — expertise ${domain.nameFr.toLowerCase()} avec ${years} ans d'expérience.`,
        countryId: cameroon.id,
        cityId: city.id,
        availability,
        noticePeriodDays: availability === "NOTICE" ? 30 : null,
        mobilityScope,
        opportunityTypes: ["EMPLOYMENT", "MISSION"],
        isActive: true,
        isSearchable: true,
        moderationStatus: "APPROVED",
        completeness: 70 + (i % 25),
        publishedAt: new Date(),
      },
      update: {
        headline: `Professionnel ${domain.nameFr}`,
        yearsExperience: years,
        moderationStatus: "APPROVED",
      },
    });
    const skills = await prisma.skill.findMany({
      where: { subDomain: { domainId: domain.id } },
      take: 4,
    });
    await attachSkills(profile.id, skills);
  }

  // Organisations + recruteurs
  const sogeaOwner = await upsertCredentialUser(prisma, {
    email: "rh@sogea-satom.demo.afrikvitae.local",
    name: "RH Sogea-Satom",
    role: "RECRUITER",
    passwordHash,
  });
  const razelOwner = await upsertCredentialUser(prisma, {
    email: "rh@razel.demo.afrikvitae.local",
    name: "RH Razel Cameroun",
    role: "RECRUITER",
    passwordHash,
  });
  const africOwner = await upsertCredentialUser(prisma, {
    email: "consultant@africsearch.demo.afrikvitae.local",
    name: "Consultant AfricSearch",
    role: "RECRUITER",
    passwordHash,
  });
  const discoveryOwner = await upsertCredentialUser(prisma, {
    email: "owner@startup.demo.afrikvitae.local",
    name: "Fondateur Startup Demo",
    role: "RECRUITER",
    passwordHash,
  });

  async function upsertOrg(input: {
    key: string;
    name: string;
    sectorDomainId: string;
    cityId: string;
    website: string;
    verificationStatus: OrgVerificationStatus;
    ownerId: string;
  }) {
    const id = seedId("org", input.key);
    const org = await prisma.organization.upsert({
      where: { id },
      create: {
        id,
        name: input.name,
        sectorDomainId: input.sectorDomainId,
        countryId: cameroon.id,
        cityId: input.cityId,
        website: input.website,
        description: `${input.name} — organisation de démonstration AFRIKVITAE.`,
        professionalEmailDomain: `${input.key}.demo`,
        verificationStatus: input.verificationStatus,
      },
      update: {
        name: input.name,
        verificationStatus: input.verificationStatus,
        sectorDomainId: input.sectorDomainId,
        cityId: input.cityId,
      },
    });
    await prisma.organizationMember.upsert({
      where: {
        organizationId_userId: { organizationId: org.id, userId: input.ownerId },
      },
      create: {
        organizationId: org.id,
        userId: input.ownerId,
        role: "OWNER",
      },
      update: { role: "OWNER" },
    });
    return org;
  }

  const sogea = await upsertOrg({
    key: "sogea",
    name: "Sogea-Satom Cameroun",
    sectorDomainId: domainBtp.id,
    cityId: douala.id,
    website: "https://www.sogea-satom.com",
    verificationStatus: "VERIFIED",
    ownerId: sogeaOwner.id,
  });
  const razel = await upsertOrg({
    key: "razel",
    name: "Razel Cameroun",
    sectorDomainId: domainBtp.id,
    cityId: douala.id,
    website: "https://www.razel-bec.com",
    verificationStatus: "VERIFIED",
    ownerId: razelOwner.id,
  });
  const africSearch = await upsertOrg({
    key: "africsearch",
    name: "Cabinet AfricSearch",
    sectorDomainId: domainIa.id,
    cityId: douala.id,
    website: "https://africsearch.demo",
    verificationStatus: "VERIFIED",
    ownerId: africOwner.id,
  });
  const discoveryOrg = await upsertOrg({
    key: "discovery",
    name: "Startup Découverte Demo",
    sectorDomainId: domainFinance.id,
    cityId: yaounde.id,
    website: "https://startup.demo",
    verificationStatus: "PENDING",
    ownerId: discoveryOwner.id,
  });

  const planSme = await prisma.plan.findUniqueOrThrow({ where: { code: "RECRUITER_SME" } });
  const planPro = await prisma.plan.findUniqueOrThrow({ where: { code: "RECRUITER_PRO" } });
  const planDiscovery = await prisma.plan.findUniqueOrThrow({
    where: { code: "RECRUITER_DISCOVERY" },
  });

  const now = new Date();
  const periodEnd = new Date(now);
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  async function upsertActiveSubscription(organizationId: string, planId: string, key: string) {
    const id = seedId("sub", key);
    return prisma.subscription.upsert({
      where: { id },
      create: {
        id,
        organizationId,
        planId,
        status: "ACTIVE" satisfies SubscriptionStatus,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      },
      update: {
        planId,
        status: "ACTIVE",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
    });
  }

  await upsertActiveSubscription(sogea.id, planSme.id, "sogea-sme");
  await upsertActiveSubscription(africSearch.id, planPro.id, "afric-pro");
  await upsertActiveSubscription(discoveryOrg.id, planDiscovery.id, "discovery-free");

  async function upsertOffer(input: {
    key: string;
    organizationId: string;
    createdById: string;
    title: string;
    description: string;
    opportunityType: OpportunityType;
    domainId: string;
    cityId: string;
    experienceMin: number;
    status?: OfferStatus;
  }) {
    const id = seedId("offer", input.key);
    return prisma.offer.upsert({
      where: { id },
      create: {
        id,
        organizationId: input.organizationId,
        createdById: input.createdById,
        title: input.title,
        description: input.description,
        opportunityType: input.opportunityType,
        domainId: input.domainId,
        experienceMin: input.experienceMin,
        experienceMax: input.experienceMin + 8,
        qualifications: "Diplôme d'ingénieur ou équivalent, expérience terrain.",
        countryId: cameroon.id,
        cityId: input.cityId,
        diffusionMode: "PUBLIC_TARGETED",
        status: input.status ?? "PUBLISHED",
        publishedAt: now,
        expiresAt: periodEnd,
      },
      update: {
        title: input.title,
        description: input.description,
        status: input.status ?? "PUBLISHED",
        publishedAt: now,
      },
    });
  }

  // Offres maquettes 02, 08, 12
  const offerChefProjet = await upsertOffer({
    key: "chef-projet-routier",
    organizationId: sogea.id,
    createdById: sogeaOwner.id,
    title: "Ingénieur Chef de Projet Routier",
    description:
      "Pilotage de projets routiers à Douala : planning, coordination entreprises, qualité et sécurité.",
    opportunityType: "EMPLOYMENT",
    domainId: domainBtp.id,
    cityId: douala.id,
    experienceMin: 5,
  });
  await upsertOffer({
    key: "consultant-barrage",
    organizationId: sogea.id,
    createdById: sogeaOwner.id,
    title: "Consultant Génie Civil — Barrage",
    description:
      "Mission de conseil sur un projet de barrage : études techniques, suivi d'exécution et contrôle qualité.",
    opportunityType: "CONSULTING",
    domainId: domainBtp.id,
    cityId: douala.id,
    experienceMin: 8,
  });
  const offerDirecteurTechnique = await upsertOffer({
    key: "directeur-technique-chantier",
    organizationId: razel.id,
    createdById: razelOwner.id,
    title: "Directeur Technique Chantier",
    description:
      "Direction technique d'un grand chantier à Douala, management d'équipes et interface client.",
    opportunityType: "EMPLOYMENT",
    domainId: domainBtp.id,
    cityId: douala.id,
    experienceMin: 10,
  });
  await upsertOffer({
    key: "data-scientist-scoring",
    organizationId: africSearch.id,
    createdById: africOwner.id,
    title: "Data Scientist & Scoring Crédit",
    description:
      "Conception et industrialisation de modèles de scoring crédit pour une institution financière.",
    opportunityType: "EMPLOYMENT",
    domainId: domainIa.id,
    cityId: yaounde.id,
    experienceMin: 5,
  });
  await upsertOffer({
    key: "directeur-financier",
    organizationId: africSearch.id,
    createdById: africOwner.id,
    title: "Directeur Financier Groupe",
    description: "Pilotage financier groupe, reporting et conformité OHADA.",
    opportunityType: "EMPLOYMENT",
    domainId: domainFinance.id,
    cityId: douala.id,
    experienceMin: 12,
    status: "PENDING_REVIEW",
  });

  // Candidature Jean-Paul → Razel (maquette 08)
  const applicationId = seedId("app", "jp-razel");
  await prisma.application.upsert({
    where: {
      offerId_candidateId: {
        offerId: offerDirecteurTechnique.id,
        candidateId: jeanPaul.id,
      },
    },
    create: {
      id: applicationId,
      offerId: offerDirecteurTechnique.id,
      candidateId: jeanPaul.id,
      coverMessage: "Je candidate pour le poste de Directeur Technique Chantier.",
      matchScore: 86,
      matchReasons: ["Domaine principal identique", "8 ans d'expérience", "Mobilité Cameroun"],
      status: "IN_REVIEW" satisfies ApplicationStatus,
    },
    update: {
      status: "IN_REVIEW",
      matchScore: 86,
    },
  });

  await prisma.applicationEvent.deleteMany({ where: { applicationId } });
  await prisma.applicationEvent.createMany({
    data: [
      {
        id: seedId("appevt", "jp-razel-submitted"),
        applicationId,
        type: "STATUS_CHANGE",
        toStatus: "SUBMITTED",
        visibleToCandidate: true,
        actorId: jeanPaulUser.id,
      },
      {
        id: seedId("appevt", "jp-razel-cv"),
        applicationId,
        type: "CV_VIEWED",
        visibleToCandidate: true,
        actorId: razelOwner.id,
      },
    ],
  });

  await prisma.contactRequest.upsert({
    where: { id: seedId("contact", "afric-jp") },
    create: {
      id: seedId("contact", "afric-jp"),
      organizationId: africSearch.id,
      senderId: africOwner.id,
      candidateId: jeanPaul.id,
      isConfidential: true,
      message:
        "Bonjour Jean-Paul, votre expertise en ouvrages d'art correspond à un projet confidentiel au Cameroun. Souhaitez-vous échanger ?",
      status: "PENDING",
      expiresAt: periodEnd,
    },
    update: {
      message:
        "Bonjour Jean-Paul, votre expertise en ouvrages d'art correspond à un projet confidentiel au Cameroun. Souhaitez-vous échanger ?",
      status: "PENDING",
      expiresAt: periodEnd,
    },
  });

  await prisma.favorite.upsert({
    where: {
      organizationId_candidateId_listName: {
        organizationId: africSearch.id,
        candidateId: nadine.id,
        listName: "Shortlist",
      },
    },
    create: {
      organizationId: africSearch.id,
      candidateId: nadine.id,
      addedById: africOwner.id,
      listName: "Shortlist",
      note: "Profil IA prioritaire",
    },
    update: { note: "Profil IA prioritaire" },
  });

  void offerChefProjet;
  void admin;
}
