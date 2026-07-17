// Tax/registration fields have no backing table in the backend yet (no
// invoicing or contracts system exists — see docs section 7). Stored
// locally per-device only, purely so this page is usable today; replace
// with a real API once that data model exists.

export interface TaxInfo {
  vatNumber: string;
  vatRate: string;
  vatRegistered: boolean;
}

export interface RegistrationInfo {
  commercialRegNumber: string;
  contractDate: string;
  complianceStatus: "active" | "under_review";
}

const TAX_KEY = "smart-scan-local-tax-info";
const REGISTRATION_KEY = "smart-scan-local-registration-info";

export function getTaxInfo(): TaxInfo {
  const raw = localStorage.getItem(TAX_KEY);
  return raw ? JSON.parse(raw) : { vatNumber: "", vatRate: "", vatRegistered: false };
}

export function setTaxInfo(info: TaxInfo) {
  localStorage.setItem(TAX_KEY, JSON.stringify(info));
}

export function getRegistrationInfo(): RegistrationInfo {
  const raw = localStorage.getItem(REGISTRATION_KEY);
  return raw
    ? JSON.parse(raw)
    : { commercialRegNumber: "", contractDate: "", complianceStatus: "under_review" };
}

export function setRegistrationInfo(info: RegistrationInfo) {
  localStorage.setItem(REGISTRATION_KEY, JSON.stringify(info));
}
