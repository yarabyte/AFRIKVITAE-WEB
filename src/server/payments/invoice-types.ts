export type BillingLegal = {
  companyName: string;
  address: string;
  city: string;
  country: string;
  email: string;
  niu?: string;
  rccm?: string;
};

export const DEFAULT_BILLING_LEGAL: BillingLegal = {
  companyName: "Yarabyte SARL — AFRIKVITAE",
  address: "Douala",
  city: "Douala",
  country: "Cameroun",
  email: "facturation@afrikvitae.com",
};
