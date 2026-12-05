import "dotenv/config";

import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import { POST as postOnboardingRole } from "@/app/api/v1/onboarding/role/route";
import {
  GET as getExperience,
  PATCH as patchExperience,
} from "@/app/api/v1/candidate/experiences/[id]/route";
import { POST as postExperience } from "@/app/api/v1/candidate/experiences/route";
import { DELETE as deleteCv, GET as getCv, POST as postCv } from "@/app/api/v1/candidate/cv/route";
import { GET as downloadCv } from "@/app/api/v1/candidate/cv/download/route";
import { GET as getProfile, PATCH as patchProfile } from "@/app/api/v1/candidate/profile/route";
import {
  GET as getVisibility,
  PATCH as patchVisibility,
} from "@/app/api/v1/candidate/visibility/route";
import { POST as deleteAccount } from "@/app/api/v1/account/delete/route";
import { POST as deactivateAccount } from "@/app/api/v1/account/deactivate/route";
import { auth } from "@/server/auth";
import { prisma } from "@/server/db";
import {
  clearCapturedMails,
  extractOtpFromMail,
  getCapturedMails,
} from "@/server/notifications/captured-mails";
import { putObjectForTests } from "@/server/storage";
import { POST as presignUpload } from "@/app/api/v1/uploads/presign/route";

function uniqueEmail(prefix: string): string {
  return `${prefix}.${randomUUID().slice(0, 8)}@test.afrikvitae.local`;
}

async function cleanupUserByEmail(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  await prisma.user.delete({ where: { id: user.id } });
}

async function createCandidate(
  prefix: string,
  password = "Secret123",
): Promise<{ email: string; password: string; token: string; profileId: string }> {
  const email = uniqueEmail(prefix);
  clearCapturedMails();
  await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: "Amina Nguema",
      intendedRole: "CANDIDATE",
    } as never,
  });
  const mail = getCapturedMails({ to: email, subjectIncludes: "vérification" })[0];
  if (!mail) throw new Error("OTP mail missing");
  const otp = extractOtpFromMail(mail);
  if (!otp) throw new Error("OTP missing");
  await auth.api.verifyEmailOTP({ body: { email, otp } });
  const signIn = await auth.api.signInEmail({ body: { email, password } });
  if (!signIn.token) throw new Error("token missing");

  const domain = await prisma.domain.findFirstOrThrow({
    where: { code: "01", isActive: true },
  });

  const onboardingRes = await postOnboardingRole(
    new Request("http://localhost/api/v1/onboarding/role", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${signIn.token}`,
      },
      body: JSON.stringify({ role: "CANDIDATE", primaryDomainId: domain.id }),
    }),
  );
  expect(onboardingRes.status).toBe(200);
  const body = (await onboardingRes.json()) as { candidateProfileId: string };

  return {
    email,
    password,
    token: signIn.token,
    profileId: body.candidateProfileId,
  };
}

function authHeaders(token: string): HeadersInit {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${token}`,
  };
}

describe("candidate profile W04", () => {
  const emails: string[] = [];

  afterAll(async () => {
    for (const email of emails) {
      await cleanupUserByEmail(email);
    }
    await prisma.$disconnect();
  });

  it("recalcule la complétude et conseille la certification", async () => {
    const a = await createCandidate("cand-complete");
    emails.push(a.email);

    const country = await prisma.country.findFirstOrThrow({ where: { iso2: "CM" } });
    const city = await prisma.city.findFirstOrThrow({ where: { countryId: country.id } });
    const language = await prisma.language.findFirstOrThrow();
    const skill = await prisma.skill.findFirstOrThrow({ where: { isApproved: true } });

    // Remplir presque tout sauf certification
    await patchProfile(
      new Request("http://localhost/api/v1/candidate/profile", {
        method: "PATCH",
        headers: authHeaders(a.token),
        body: JSON.stringify({
          headline: "Ingénieure logiciel",
          summary: "x".repeat(160),
          countryId: country.id,
          cityId: city.id,
          availability: "IMMEDIATE",
          mobilityScope: "AFRICA",
          yearsExperience: 5,
        }),
      }),
    );

    await prisma.candidateSkill.create({
      data: {
        candidateId: a.profileId,
        skillId: skill.id,
        isTop: true,
        sortOrder: 0,
      },
    });
    // Need 3 skills — create two more approved or reuse with unique skills
    const skills = await prisma.skill.findMany({ where: { isApproved: true }, take: 3 });
    await prisma.candidateSkill.deleteMany({ where: { candidateId: a.profileId } });
    await prisma.candidateSkill.createMany({
      data: skills.map((s, i) => ({
        candidateId: a.profileId,
        skillId: s.id,
        isTop: i === 0,
        sortOrder: i,
      })),
    });

    await prisma.experience.create({
      data: {
        candidateId: a.profileId,
        title: "Dev",
        company: "Acme",
        startDate: new Date("2020-01-01"),
        isCurrent: true,
      },
    });
    await prisma.education.create({
      data: {
        candidateId: a.profileId,
        school: "ENSPY",
        degree: "Master",
      },
    });
    await prisma.candidateLanguage.create({
      data: {
        candidateId: a.profileId,
        languageId: language.id,
        level: "FLUENT",
      },
    });

    // Photo + CV via storage keys without full upload path for photo (set key directly after put)
    const photoKey = `photo/${(await prisma.user.findUniqueOrThrow({ where: { email: a.email } })).id}/${randomUUID()}.jpg`;
    await putObjectForTests({
      key: photoKey,
      body: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
      contentType: "image/jpeg",
    });
    await prisma.candidateProfile.update({
      where: { id: a.profileId },
      data: { photoKey },
    });

    const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n", "utf8");
    const userId = (await prisma.user.findUniqueOrThrow({ where: { email: a.email } })).id;
    const cvKey = `cv/${userId}/${randomUUID()}.pdf`;
    await putObjectForTests({ key: cvKey, body: pdf, contentType: "application/pdf" });
    await prisma.candidateDocument.create({
      data: {
        candidateId: a.profileId,
        kind: "CV",
        storageKey: cvKey,
        fileName: "cv.pdf",
        mimeType: "application/pdf",
        sizeBytes: pdf.byteLength,
        isCurrent: true,
      },
    });

    // Trigger recalc via profile patch
    const res = await patchProfile(
      new Request("http://localhost/api/v1/candidate/profile", {
        method: "PATCH",
        headers: authHeaders(a.token),
        body: JSON.stringify({ headline: "Ingénieure logiciel senior" }),
      }),
    );
    expect(res.status).toBe(200);
    const profile = (await res.json()) as {
      completeness: { score: number; topHintFr: string | null; missing: { block: string }[] };
    };
    expect(profile.completeness.score).toBe(95);
    expect(profile.completeness.missing[0]?.block).toBe("certification");
    expect(profile.completeness.topHintFr).toContain("certification");
  });

  it("refuse l'accès à l'expérience d'un autre candidat (404)", async () => {
    const a = await createCandidate("cand-owner-a");
    const b = await createCandidate("cand-owner-b");
    emails.push(a.email, b.email);

    const createRes = await postExperience(
      new Request("http://localhost/api/v1/candidate/experiences", {
        method: "POST",
        headers: authHeaders(a.token),
        body: JSON.stringify({
          title: "Dev",
          company: "Acme",
          startDate: new Date("2021-01-01").toISOString(),
          isCurrent: true,
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const exp = (await createRes.json()) as { id: string };

    const getRes = await getExperience(
      new Request(`http://localhost/api/v1/candidate/experiences/${exp.id}`, {
        method: "GET",
        headers: authHeaders(b.token),
      }),
      { params: Promise.resolve({ id: exp.id }) },
    );
    expect(getRes.status).toBe(404);

    const patchRes = await patchExperience(
      new Request(`http://localhost/api/v1/candidate/experiences/${exp.id}`, {
        method: "PATCH",
        headers: authHeaders(b.token),
        body: JSON.stringify({ title: "Hacked" }),
      }),
      { params: Promise.resolve({ id: exp.id }) },
    );
    expect(patchRes.status).toBe(404);
  });

  it("gère CV upload, 3 versions max, suppression et download", async () => {
    const a = await createCandidate("cand-cv");
    emails.push(a.email);
    const userId = (await prisma.user.findUniqueOrThrow({ where: { email: a.email } })).id;
    const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n", "utf8");

    async function uploadOne(name: string) {
      const presign = await presignUpload(
        new Request("http://localhost/api/v1/uploads/presign", {
          method: "POST",
          headers: authHeaders(a.token),
          body: JSON.stringify({
            kind: "CV",
            mimeType: "application/pdf",
            sizeBytes: pdf.byteLength,
          }),
        }),
      );
      const { key } = (await presign.json()) as { key: string };
      await putObjectForTests({ key, body: pdf, contentType: "application/pdf" });
      const res = await postCv(
        new Request("http://localhost/api/v1/candidate/cv", {
          method: "POST",
          headers: authHeaders(a.token),
          body: JSON.stringify({ key, fileName: name }),
        }),
      );
      expect(res.status).toBe(200);
      return (await res.json()) as { fileName: string; versionCount: number };
    }

    const v1 = await uploadOne("cv-v1.pdf");
    expect(v1.fileName).toBe("cv-v1.pdf");
    expect(v1.versionCount).toBe(1);

    await uploadOne("cv-v2.pdf");
    await uploadOne("cv-v3.pdf");
    const v4 = await uploadOne("cv-v4.pdf");
    expect(v4.fileName).toBe("cv-v4.pdf");
    expect(v4.versionCount).toBe(3);

    const count = await prisma.candidateDocument.count({
      where: { candidateId: a.profileId, kind: "CV" },
    });
    expect(count).toBe(3);

    const getRes = await getCv(
      new Request("http://localhost/api/v1/candidate/cv", {
        method: "GET",
        headers: authHeaders(a.token),
      }),
    );
    expect(getRes.status).toBe(200);
    const current = (await getRes.json()) as { uploadedAtLabel: string };
    expect(current.uploadedAtLabel).toMatch(/^Mis à jour le /);

    const dl = await downloadCv(
      new Request("http://localhost/api/v1/candidate/cv/download", {
        method: "GET",
        headers: authHeaders(a.token),
      }),
    );
    expect(dl.status).toBe(200);
    const dlBody = (await dl.json()) as { downloadUrl: string };
    expect(dlBody.downloadUrl).toContain("http");

    const del = await deleteCv(
      new Request("http://localhost/api/v1/candidate/cv", {
        method: "DELETE",
        headers: authHeaders(a.token),
      }),
    );
    expect(del.status).toBe(200);
    void userId;
  });

  it("hideExactCity n'altère pas cityId stocké", async () => {
    const a = await createCandidate("cand-hide-city");
    emails.push(a.email);
    const country = await prisma.country.findFirstOrThrow({ where: { iso2: "CM" } });
    const city = await prisma.city.findFirstOrThrow({ where: { countryId: country.id } });

    await patchProfile(
      new Request("http://localhost/api/v1/candidate/profile", {
        method: "PATCH",
        headers: authHeaders(a.token),
        body: JSON.stringify({ countryId: country.id, cityId: city.id }),
      }),
    );

    const before = await prisma.candidateProfile.findUniqueOrThrow({
      where: { id: a.profileId },
    });
    expect(before.cityId).toBe(city.id);

    const vis = await patchVisibility(
      new Request("http://localhost/api/v1/candidate/visibility", {
        method: "PATCH",
        headers: authHeaders(a.token),
        body: JSON.stringify({ hideExactCity: true }),
      }),
    );
    expect(vis.status).toBe(200);
    const visBody = (await vis.json()) as { hideExactCity: boolean };
    expect(visBody.hideExactCity).toBe(true);

    const after = await prisma.candidateProfile.findUniqueOrThrow({
      where: { id: a.profileId },
    });
    expect(after.cityId).toBe(city.id);
    expect(after.hideExactCity).toBe(true);

    const getVis = await getVisibility(
      new Request("http://localhost/api/v1/candidate/visibility", {
        method: "GET",
        headers: authHeaders(a.token),
      }),
    );
    expect(getVis.status).toBe(200);
  });

  it("suppression de compte retire le candidat de la recherche brute", async () => {
    const a = await createCandidate("cand-delete");
    emails.push(a.email);

    await prisma.$executeRaw`SELECT refresh_candidate_search_document(${a.profileId})`;
    await prisma.candidateProfile.update({
      where: { id: a.profileId },
      data: { headline: "Expert blockchain Douala uniqueXYZ99" },
    });
    await prisma.$executeRaw`SELECT refresh_candidate_search_document(${a.profileId})`;

    const before = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM "CandidateProfile"
      WHERE "searchDocument" @@ plainto_tsquery('french_unaccent', 'uniqueXYZ99')
    `;
    expect(before.some((r) => r.id === a.profileId)).toBe(true);

    const deact = await deactivateAccount(
      new Request("http://localhost/api/v1/account/deactivate", {
        method: "POST",
        headers: authHeaders(a.token),
      }),
    );
    expect(deact.status).toBe(200);

    // Re-sign in after deactivate (sessions kept) — still same token
    const del = await deleteAccount(
      new Request("http://localhost/api/v1/account/delete", {
        method: "POST",
        headers: authHeaders(a.token),
        body: JSON.stringify({ password: a.password }),
      }),
    );
    expect(del.status).toBe(200);

    const after = await prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM "CandidateProfile"
      WHERE "searchDocument" @@ plainto_tsquery('french_unaccent', 'uniqueXYZ99')
    `;
    expect(after.some((r) => r.id === a.profileId)).toBe(false);

    const profile = await prisma.candidateProfile.findUniqueOrThrow({
      where: { id: a.profileId },
    });
    expect(profile.isActive).toBe(false);
    expect(profile.isSearchable).toBe(false);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: a.email } });
    expect(user.status).toBe("DELETED");
  });

  it("GET /candidate/profile renvoie les champs de la maquette", async () => {
    const a = await createCandidate("cand-get");
    emails.push(a.email);
    const res = await getProfile(
      new Request("http://localhost/api/v1/candidate/profile", {
        method: "GET",
        headers: authHeaders(a.token),
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toHaveProperty("firstName");
    expect(body).toHaveProperty("completeness");
    expect(body).toHaveProperty("skills");
    expect(body).toHaveProperty("experiences");
    expect(body).toHaveProperty("cvVisibility");
    expect(body).toHaveProperty("hideExactCity");
  });

  it("CRUD expériences / formations / certifications + listes skills/langues/mobilité/photo", async () => {
    const a = await createCandidate("cand-crud");
    emails.push(a.email);
    const userId = (await prisma.user.findUniqueOrThrow({ where: { email: a.email } })).id;
    const country = await prisma.country.findFirstOrThrow({ where: { iso2: "CM" } });
    const language = await prisma.language.findFirstOrThrow();
    const domain = await prisma.domain.findFirstOrThrow({
      where: { code: "01", isActive: true },
    });
    const skill = await prisma.skill.findFirstOrThrow({ where: { isApproved: true } });

    // Expérience
    const expCreate = await postExperience(
      new Request("http://localhost/api/v1/candidate/experiences", {
        method: "POST",
        headers: authHeaders(a.token),
        body: JSON.stringify({
          title: "Dev",
          company: "Acme",
          startDate: new Date("2020-01-01").toISOString(),
          isCurrent: true,
        }),
      }),
    );
    const exp = (await expCreate.json()) as { id: string };

    const expGet = await getExperience(
      new Request(`http://localhost/api/v1/candidate/experiences/${exp.id}`, {
        method: "GET",
        headers: authHeaders(a.token),
      }),
      { params: Promise.resolve({ id: exp.id }) },
    );
    expect(expGet.status).toBe(200);

    const expPatch = await patchExperience(
      new Request(`http://localhost/api/v1/candidate/experiences/${exp.id}`, {
        method: "PATCH",
        headers: authHeaders(a.token),
        body: JSON.stringify({ title: "Lead Dev", location: "Douala" }),
      }),
      { params: Promise.resolve({ id: exp.id }) },
    );
    expect(expPatch.status).toBe(200);

    const { GET: listExp } = await import("@/app/api/v1/candidate/experiences/route");
    const listExpRes = await listExp(
      new Request("http://localhost/api/v1/candidate/experiences", {
        method: "GET",
        headers: authHeaders(a.token),
      }),
    );
    expect(listExpRes.status).toBe(200);

    const { DELETE: deleteExp } = await import("@/app/api/v1/candidate/experiences/[id]/route");
    const delExp = await deleteExp(
      new Request(`http://localhost/api/v1/candidate/experiences/${exp.id}`, {
        method: "DELETE",
        headers: authHeaders(a.token),
      }),
      { params: Promise.resolve({ id: exp.id }) },
    );
    expect(delExp.status).toBe(200);

    // Formation
    const { GET: listEdu, POST: postEdu } = await import("@/app/api/v1/candidate/educations/route");
    const {
      GET: getEdu,
      PATCH: patchEdu,
      DELETE: deleteEdu,
    } = await import("@/app/api/v1/candidate/educations/[id]/route");

    const eduCreate = await postEdu(
      new Request("http://localhost/api/v1/candidate/educations", {
        method: "POST",
        headers: authHeaders(a.token),
        body: JSON.stringify({
          school: "ENSPY",
          degree: "Master",
          field: "Génie logiciel",
          startDate: new Date("2015-01-01").toISOString(),
          endDate: new Date("2018-01-01").toISOString(),
        }),
      }),
    );
    expect(eduCreate.status).toBe(201);
    const edu = (await eduCreate.json()) as { id: string };
    expect(
      (
        await getEdu(
          new Request(`http://localhost/api/v1/candidate/educations/${edu.id}`, {
            method: "GET",
            headers: authHeaders(a.token),
          }),
          { params: Promise.resolve({ id: edu.id }) },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await patchEdu(
          new Request(`http://localhost/api/v1/candidate/educations/${edu.id}`, {
            method: "PATCH",
            headers: authHeaders(a.token),
            body: JSON.stringify({ degree: "Ingénieur" }),
          }),
          { params: Promise.resolve({ id: edu.id }) },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await listEdu(
          new Request("http://localhost/api/v1/candidate/educations", {
            method: "GET",
            headers: authHeaders(a.token),
          }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await deleteEdu(
          new Request(`http://localhost/api/v1/candidate/educations/${edu.id}`, {
            method: "DELETE",
            headers: authHeaders(a.token),
          }),
          { params: Promise.resolve({ id: edu.id }) },
        )
      ).status,
    ).toBe(200);

    // Certification
    const { GET: listCert, POST: postCert } =
      await import("@/app/api/v1/candidate/certifications/route");
    const {
      GET: getCert,
      PATCH: patchCert,
      DELETE: deleteCert,
    } = await import("@/app/api/v1/candidate/certifications/[id]/route");

    const certCreate = await postCert(
      new Request("http://localhost/api/v1/candidate/certifications", {
        method: "POST",
        headers: authHeaders(a.token),
        body: JSON.stringify({
          name: "AWS SAA",
          issuer: "Amazon",
          issuedAt: new Date("2024-01-01").toISOString(),
        }),
      }),
    );
    expect(certCreate.status).toBe(201);
    const cert = (await certCreate.json()) as { id: string };
    expect(
      (
        await getCert(
          new Request(`http://localhost/api/v1/candidate/certifications/${cert.id}`, {
            method: "GET",
            headers: authHeaders(a.token),
          }),
          { params: Promise.resolve({ id: cert.id }) },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await patchCert(
          new Request(`http://localhost/api/v1/candidate/certifications/${cert.id}`, {
            method: "PATCH",
            headers: authHeaders(a.token),
            body: JSON.stringify({ name: "AWS Solutions Architect" }),
          }),
          { params: Promise.resolve({ id: cert.id }) },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await listCert(
          new Request("http://localhost/api/v1/candidate/certifications", {
            method: "GET",
            headers: authHeaders(a.token),
          }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await deleteCert(
          new Request(`http://localhost/api/v1/candidate/certifications/${cert.id}`, {
            method: "DELETE",
            headers: authHeaders(a.token),
          }),
          { params: Promise.resolve({ id: cert.id }) },
        )
      ).status,
    ).toBe(200);

    // Skills / languages / mobility
    const { PUT: putSkills } = await import("@/app/api/v1/candidate/skills/route");
    const { PUT: putLanguages } = await import("@/app/api/v1/candidate/languages/route");
    const { PUT: putMobility } = await import("@/app/api/v1/candidate/mobility/route");

    const skillsRes = await putSkills(
      new Request("http://localhost/api/v1/candidate/skills", {
        method: "PUT",
        headers: authHeaders(a.token),
        body: JSON.stringify({
          skills: [
            { skillId: skill.id, isTop: true },
            { name: "SaisieLibreXYZ", isTop: false },
          ],
        }),
      }),
    );
    expect(skillsRes.status).toBe(200);

    const langRes = await putLanguages(
      new Request("http://localhost/api/v1/candidate/languages", {
        method: "PUT",
        headers: authHeaders(a.token),
        body: JSON.stringify({
          languages: [{ languageId: language.id, level: "FLUENT" }],
        }),
      }),
    );
    expect(langRes.status).toBe(200);

    const mobRes = await putMobility(
      new Request("http://localhost/api/v1/candidate/mobility", {
        method: "PUT",
        headers: authHeaders(a.token),
        body: JSON.stringify({
          countryIds: [country.id],
          secondaryDomainIds: [domain.id],
        }),
      }),
    );
    expect(mobRes.status).toBe(200);

    // Photo
    const { PUT: putPhoto } = await import("@/app/api/v1/candidate/profile/photo/route");
    const { POST: presign } = await import("@/app/api/v1/uploads/presign/route");
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9, 0x00, 0x00, 0x00, 0x00]);
    const presignRes = await presign(
      new Request("http://localhost/api/v1/uploads/presign", {
        method: "POST",
        headers: authHeaders(a.token),
        body: JSON.stringify({
          kind: "PHOTO",
          mimeType: "image/jpeg",
          sizeBytes: Math.max(jpeg.byteLength, 100),
        }),
      }),
    );
    const { key: photoKey } = (await presignRes.json()) as { key: string };
    await putObjectForTests({
      key: photoKey,
      body: Buffer.concat([jpeg, Buffer.alloc(100)]),
      contentType: "image/jpeg",
    });
    const photoRes = await putPhoto(
      new Request("http://localhost/api/v1/candidate/profile/photo", {
        method: "PUT",
        headers: authHeaders(a.token),
        body: JSON.stringify({ key: photoKey }),
      }),
    );
    expect(photoRes.status).toBe(200);

    // Home + stats
    const { GET: getHome } = await import("@/app/api/v1/candidate/home/route");
    const { GET: getStats } = await import("@/app/api/v1/candidate/stats/route");
    expect(
      (
        await getHome(
          new Request("http://localhost/api/v1/candidate/home", {
            method: "GET",
            headers: authHeaders(a.token),
          }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await getStats(
          new Request("http://localhost/api/v1/candidate/stats", {
            method: "GET",
            headers: authHeaders(a.token),
          }),
        )
      ).status,
    ).toBe(200);

    void userId;
  });
});
