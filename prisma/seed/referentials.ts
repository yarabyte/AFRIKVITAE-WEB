import type { CountryZone, PrismaClient } from "../../src/generated/prisma/client";

import { slugify } from "./helpers";

const DOMAINS: Array<{
  code: string;
  nameFr: string;
  nameEn: string;
  subDomains: Array<{ code: string; nameFr: string; nameEn: string }>;
  skills: string[];
}> = [
  {
    code: "01",
    nameFr: "BTP & Infrastructures",
    nameEn: "Construction & Infrastructure",
    subDomains: [
      { code: "01-ROUTES", nameFr: "Routes & Voirie", nameEn: "Roads & Streets" },
      { code: "01-OUVRAGES", nameFr: "Ouvrages d'art", nameEn: "Civil structures" },
      { code: "01-BATIMENT", nameFr: "Bâtiment", nameEn: "Buildings" },
      { code: "01-HYDRAULIQUE", nameFr: "Hydraulique & Barrages", nameEn: "Hydraulics & Dams" },
      { code: "01-CHANTIER", nameFr: "Gestion de chantier", nameEn: "Site management" },
    ],
    skills: [
      "Ouvrages d'art",
      "AutoCAD / Civil 3D",
      "Gestion de chantier",
      "Génie civil",
      "Contrôle qualité béton",
      "Voirie urbaine",
      "Études de structure",
      "Topographie",
      "BIM Revit",
      "Métré & estimation",
      "Sécurité chantier",
      "Géotechnique",
      "Assainissement",
      "Ponts et viaducs",
      "Routes bitumées",
    ],
  },
  {
    code: "02",
    nameFr: "Informatique & Systèmes d'information",
    nameEn: "IT & Information Systems",
    subDomains: [
      { code: "02-DEV", nameFr: "Développement logiciel", nameEn: "Software development" },
      { code: "02-INFRA", nameFr: "Infrastructure & Cloud", nameEn: "Infrastructure & Cloud" },
      { code: "02-SI", nameFr: "Systèmes d'information", nameEn: "Information systems" },
      { code: "02-PROD", nameFr: "Product & Delivery", nameEn: "Product & Delivery" },
      { code: "02-QA", nameFr: "Qualité & Tests", nameEn: "Quality & Testing" },
    ],
    skills: [
      "TypeScript",
      "React / Next.js",
      "Node.js",
      "PostgreSQL",
      "DevOps / CI-CD",
      "Architecture logicielle",
      "API REST",
      "Mobile Flutter",
      "Java Spring",
      "PHP Laravel",
      "Docker / Kubernetes",
      "Tests automatisés",
      "Product management",
      "Scrum / Agile",
      "Sécurité applicative",
    ],
  },
  {
    code: "03",
    nameFr: "Intelligence Artificielle (IA) & Data",
    nameEn: "Artificial Intelligence & Data",
    subDomains: [
      { code: "03-ML", nameFr: "Machine Learning", nameEn: "Machine Learning" },
      { code: "03-DATA", nameFr: "Data Engineering", nameEn: "Data Engineering" },
      { code: "03-NLP", nameFr: "NLP & Scoring", nameEn: "NLP & Scoring" },
      { code: "03-BI", nameFr: "Business Intelligence", nameEn: "Business Intelligence" },
      { code: "03-MLOps", nameFr: "MLOps", nameEn: "MLOps" },
    ],
    skills: [
      "Python / PyTorch",
      "NLP & Scoring",
      "MLOps",
      "Data Science",
      "SQL analytique",
      "Spark / Big Data",
      "Feature engineering",
      "Computer Vision",
      "LLMs & RAG",
      "Power BI / Tableau",
      "dbt",
      "Airflow",
      "Scoring crédit",
      "Statistiques",
      "TensorFlow",
    ],
  },
  {
    code: "04",
    nameFr: "Cybersécurité",
    nameEn: "Cybersecurity",
    subDomains: [
      { code: "04-SOC", nameFr: "SOC & Détection", nameEn: "SOC & Detection" },
      { code: "04-AUDIT", nameFr: "Audit & Conformité", nameEn: "Audit & Compliance" },
      { code: "04-APPSEC", nameFr: "AppSec", nameEn: "AppSec" },
      { code: "04-IAM", nameFr: "IAM & Identité", nameEn: "IAM & Identity" },
      { code: "04-GRC", nameFr: "GRC", nameEn: "GRC" },
    ],
    skills: [
      "SOC / SIEM",
      "Pentest",
      "ISO 27001",
      "IAM / SSO",
      "Threat hunting",
      "Forensics",
      "Zero Trust",
      "Cloud security",
      "OWASP",
      "Incident response",
      "RGPD / données perso",
      "Firewall / WAF",
      "Vulnerability management",
      "Secure coding",
      "SOC analyste",
    ],
  },
  {
    code: "05",
    nameFr: "Finance, Comptabilité & Audit",
    nameEn: "Finance, Accounting & Audit",
    subDomains: [
      { code: "05-COMPTA", nameFr: "Comptabilité", nameEn: "Accounting" },
      { code: "05-AUDIT", nameFr: "Audit", nameEn: "Audit" },
      { code: "05-CONTROLE", nameFr: "Contrôle de gestion", nameEn: "Management control" },
      { code: "05-TRESOR", nameFr: "Trésorerie", nameEn: "Treasury" },
      { code: "05-FISCAL", nameFr: "Fiscalité", nameEn: "Tax" },
    ],
    skills: [
      "Comptabilité OHADA",
      "Audit financier",
      "Contrôle de gestion",
      "IFRS",
      "Fiscalité Cameroun",
      "Consolidation",
      "SAP FI/CO",
      "Analyse financière",
      "Trésorerie",
      "Reporting board",
      "Due diligence",
      "Budget & forecast",
      "Paie & social",
      "Commissariat aux comptes",
      "Excel avancé",
    ],
  },
  {
    code: "06",
    nameFr: "Achats, Supply Chain & Logistique",
    nameEn: "Procurement, Supply Chain & Logistics",
    subDomains: [
      { code: "06-ACHATS", nameFr: "Achats", nameEn: "Procurement" },
      { code: "06-LOG", nameFr: "Logistique", nameEn: "Logistics" },
      { code: "06-SUPPLY", nameFr: "Supply chain", nameEn: "Supply chain" },
      { code: "06-ENTREPOT", nameFr: "Entrepôt", nameEn: "Warehousing" },
      { code: "06-TRANS", nameFr: "Transport", nameEn: "Transport" },
    ],
    skills: [
      "Achats stratégiques",
      "Négociation fournisseurs",
      "Gestion des stocks",
      "Import / Export",
      "Incoterms",
      "WMS",
      "Planification MRP",
      "Transport multimodal",
      "Douanes CEMAC",
      "Sourcing Afrique",
      "Contract management",
      "Lean logistics",
      "SAP MM",
      "Fleet management",
      "Quality suppliers",
    ],
  },
  {
    code: "07",
    nameFr: "Énergie & Mines",
    nameEn: "Energy & Mining",
    subDomains: [
      { code: "07-PETROLE", nameFr: "Pétrole & Gaz", nameEn: "Oil & Gas" },
      { code: "07-ELEC", nameFr: "Électricité", nameEn: "Power" },
      { code: "07-MINES", nameFr: "Mines", nameEn: "Mining" },
      { code: "07-RENEW", nameFr: "Énergies renouvelables", nameEn: "Renewables" },
      { code: "07-HSE", nameFr: "HSE", nameEn: "HSE" },
    ],
    skills: [
      "Exploration pétrolière",
      "Réseaux électriques",
      "Énergies solaires",
      "HSE mines",
      "Géologie minière",
      "Maintenance industrielle",
      "Production hydrocarbures",
      "Smart grid",
      "Process engineering",
      "Environmental compliance",
      "Drilling operations",
      "Power plants",
      "Mining planning",
      "Renewable project mgmt",
      "Oil & gas contracts",
    ],
  },
  {
    code: "08",
    nameFr: "Santé",
    nameEn: "Healthcare",
    subDomains: [
      { code: "08-CLINIQUE", nameFr: "Clinique", nameEn: "Clinical" },
      { code: "08-PHARMA", nameFr: "Pharmacie", nameEn: "Pharmacy" },
      { code: "08-SANTEPUB", nameFr: "Santé publique", nameEn: "Public health" },
      { code: "08-LABO", nameFr: "Laboratoire", nameEn: "Laboratory" },
      { code: "08-HOSP", nameFr: "Gestion hospitalière", nameEn: "Hospital management" },
    ],
    skills: [
      "Médecine générale",
      "Santé publique",
      "Pharmacie hospitalière",
      "Épidémiologie",
      "Laboratoire médical",
      "Gestion hospitalière",
      "Soins infirmiers",
      "Radiologie",
      "Qualité ISO 15189",
      "Vaccination",
      "Télémédecine",
      "Nutrition",
      "Santé communautaire",
      "Pharmacovigilance",
      "Dossier patient",
    ],
  },
];

const COUNTRIES: Array<{
  iso2: string;
  nameFr: string;
  nameEn: string;
  currency: string;
  zone: CountryZone;
  phonePrefix: string;
}> = [
  {
    iso2: "CM",
    nameFr: "Cameroun",
    nameEn: "Cameroon",
    currency: "XAF",
    zone: "CEMAC",
    phonePrefix: "+237",
  },
  {
    iso2: "GA",
    nameFr: "Gabon",
    nameEn: "Gabon",
    currency: "XAF",
    zone: "CEMAC",
    phonePrefix: "+241",
  },
  {
    iso2: "TD",
    nameFr: "Tchad",
    nameEn: "Chad",
    currency: "XAF",
    zone: "CEMAC",
    phonePrefix: "+235",
  },
  {
    iso2: "CG",
    nameFr: "Congo",
    nameEn: "Congo",
    currency: "XAF",
    zone: "CEMAC",
    phonePrefix: "+242",
  },
  {
    iso2: "CF",
    nameFr: "Centrafrique",
    nameEn: "Central African Republic",
    currency: "XAF",
    zone: "CEMAC",
    phonePrefix: "+236",
  },
  {
    iso2: "GQ",
    nameFr: "Guinée équatoriale",
    nameEn: "Equatorial Guinea",
    currency: "XAF",
    zone: "CEMAC",
    phonePrefix: "+240",
  },
  {
    iso2: "CI",
    nameFr: "Côte d'Ivoire",
    nameEn: "Côte d'Ivoire",
    currency: "XOF",
    zone: "UEMOA",
    phonePrefix: "+225",
  },
  {
    iso2: "SN",
    nameFr: "Sénégal",
    nameEn: "Senegal",
    currency: "XOF",
    zone: "UEMOA",
    phonePrefix: "+221",
  },
  {
    iso2: "BJ",
    nameFr: "Bénin",
    nameEn: "Benin",
    currency: "XOF",
    zone: "UEMOA",
    phonePrefix: "+229",
  },
  {
    iso2: "TG",
    nameFr: "Togo",
    nameEn: "Togo",
    currency: "XOF",
    zone: "UEMOA",
    phonePrefix: "+228",
  },
  {
    iso2: "BF",
    nameFr: "Burkina Faso",
    nameEn: "Burkina Faso",
    currency: "XOF",
    zone: "UEMOA",
    phonePrefix: "+226",
  },
  {
    iso2: "ML",
    nameFr: "Mali",
    nameEn: "Mali",
    currency: "XOF",
    zone: "UEMOA",
    phonePrefix: "+223",
  },
  {
    iso2: "NE",
    nameFr: "Niger",
    nameEn: "Niger",
    currency: "XOF",
    zone: "UEMOA",
    phonePrefix: "+227",
  },
  {
    iso2: "NG",
    nameFr: "Nigeria",
    nameEn: "Nigeria",
    currency: "NGN",
    zone: "OTHER_AFRICA",
    phonePrefix: "+234",
  },
  {
    iso2: "FR",
    nameFr: "France",
    nameEn: "France",
    currency: "EUR",
    zone: "INTERNATIONAL",
    phonePrefix: "+33",
  },
  {
    iso2: "CA",
    nameFr: "Canada",
    nameEn: "Canada",
    currency: "CAD",
    zone: "INTERNATIONAL",
    phonePrefix: "+1",
  },
];

const CAMEROON_CITIES = [
  "Douala",
  "Yaoundé",
  "Bafoussam",
  "Garoua",
  "Bamenda",
  "Maroua",
  "Ngaoundéré",
  "Bertoua",
  "Ebolowa",
  "Kribi",
  "Limbé",
  "Buea",
];

const LANGUAGES = [
  { code: "fr", nameFr: "Français", nameEn: "French" },
  { code: "en", nameFr: "Anglais", nameEn: "English" },
  { code: "ar", nameFr: "Arabe", nameEn: "Arabic" },
  { code: "es", nameFr: "Espagnol", nameEn: "Spanish" },
  { code: "pt", nameFr: "Portugais", nameEn: "Portuguese" },
  { code: "de", nameFr: "Allemand", nameEn: "German" },
  { code: "zh", nameFr: "Chinois", nameEn: "Chinese" },
  { code: "ff", nameFr: "Fulfulde", nameEn: "Fulfulde" },
  { code: "ewo", nameFr: "Ewondo", nameEn: "Ewondo" },
  { code: "dua", nameFr: "Duala", nameEn: "Duala" },
];

export async function seedReferentials(prisma: PrismaClient) {
  for (const [index, domain] of DOMAINS.entries()) {
    const created = await prisma.domain.upsert({
      where: { code: domain.code },
      create: {
        code: domain.code,
        nameFr: domain.nameFr,
        nameEn: domain.nameEn,
        sortOrder: index + 1,
        isActive: true,
      },
      update: {
        nameFr: domain.nameFr,
        nameEn: domain.nameEn,
        sortOrder: index + 1,
        isActive: true,
      },
    });

    const subDomainIds: string[] = [];
    for (const [sdIndex, sd] of domain.subDomains.entries()) {
      const sub = await prisma.subDomain.upsert({
        where: { domainId_code: { domainId: created.id, code: sd.code } },
        create: {
          domainId: created.id,
          code: sd.code,
          nameFr: sd.nameFr,
          nameEn: sd.nameEn,
          sortOrder: sdIndex + 1,
        },
        update: {
          nameFr: sd.nameFr,
          nameEn: sd.nameEn,
          sortOrder: sdIndex + 1,
        },
      });
      subDomainIds.push(sub.id);
    }

    for (const [skillIndex, skillName] of domain.skills.entries()) {
      const slug = slugify(`${domain.code}-${skillName}`);
      const subDomainId = subDomainIds[skillIndex % subDomainIds.length];
      await prisma.skill.upsert({
        where: { slug },
        create: {
          slug,
          nameFr: skillName,
          nameEn: skillName,
          subDomainId,
          isApproved: true,
        },
        update: {
          nameFr: skillName,
          nameEn: skillName,
          subDomainId,
          isApproved: true,
        },
      });
    }
  }

  for (const country of COUNTRIES) {
    await prisma.country.upsert({
      where: { iso2: country.iso2 },
      create: country,
      update: {
        nameFr: country.nameFr,
        nameEn: country.nameEn,
        currency: country.currency,
        zone: country.zone,
        phonePrefix: country.phonePrefix,
      },
    });
  }

  const cameroon = await prisma.country.findUniqueOrThrow({ where: { iso2: "CM" } });
  for (const cityName of CAMEROON_CITIES) {
    await prisma.city.upsert({
      where: { countryId_nameFr: { countryId: cameroon.id, nameFr: cityName } },
      create: {
        countryId: cameroon.id,
        nameFr: cityName,
        nameEn: cityName,
      },
      update: { nameEn: cityName },
    });
  }

  for (const language of LANGUAGES) {
    await prisma.language.upsert({
      where: { code: language.code },
      create: language,
      update: { nameFr: language.nameFr, nameEn: language.nameEn },
    });
  }
}
