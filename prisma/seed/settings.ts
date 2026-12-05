import type { PrismaClient } from "../../src/generated/prisma/client";

const SETTINGS: Array<{ key: string; value: unknown }> = [
  {
    key: "matching.weights",
    value: {
      domain: 25,
      skills: 30,
      experience: 15,
      location: 15,
      availability: 10,
      languages: 5,
      mandatoryCap: 40,
    },
  },
  { key: "moderation.candidateAutoApprove", value: true },
  { key: "moderation.candidateMinCompleteness", value: 60 },
  { key: "moderation.offerRequiresReview", value: true },
  { key: "moderation.recruiterMessagingRequiresVerified", value: true },
  { key: "moderation.autoHideReportThreshold", value: 3 },
  { key: "moderation.forbiddenWords", value: [] },
  { key: "billing.graceDays", value: 3 },
  { key: "billing.vatRate", value: 0 },
  {
    key: "billing.legal",
    value: {
      companyName: "Yarabyte SARL — AFRIKVITAE",
      address: "Douala",
      city: "Douala",
      country: "Cameroun",
      email: "facturation@afrikvitae.com",
    },
  },
  { key: "privacy.hardDeleteAfterDays", value: 30 },
  { key: "privacy.inactiveCvRetentionMonths", value: 24 },
  {
    key: "visibility.limitedFields",
    value: {
      summary: true,
      allSkills: true,
      languages: true,
      mobility: true,
      experienceTitlesOnly: true,
      educationTitlesOnly: true,
      cv: false,
    },
  },
  { key: "contactRequest.expiresDays", value: 30 },
  { key: "offers.defaultDurationDays", value: 30 },
  { key: "offers.earlyAccessHours", value: 48 },
  { key: "offers.expireWarningDays", value: 3 },
  { key: "offers.compatibleMatchMinScore", value: 80 },
];

export async function seedSettings(prisma: PrismaClient) {
  for (const setting of SETTINGS) {
    await prisma.appSetting.upsert({
      where: { key: setting.key },
      create: { key: setting.key, value: setting.value as object },
      update: { value: setting.value as object },
    });
  }
}
