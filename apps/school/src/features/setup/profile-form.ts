import { isGhanaPhone } from "@/lib/phone";

export const SCHOOL_TYPES = [
  { value: "preschool", label: "Pre-school / Crèche (up to KG 2)" },
  { value: "basic-jhs", label: "Basic & JHS (KG – JHS 3)" },
  { value: "primary", label: "Primary only" },
  { value: "jhs", label: "JHS only" },
  { value: "shs", label: "Senior High School" },
  { value: "basic-shs", label: "Basic to SHS (KG – SHS 3)" },
  { value: "international", label: "International school" },
  { value: "other", label: "Other" },
] as const;

export const OWNERSHIP = [
  { value: "private", label: "Private" },
  { value: "public", label: "Public" },
  { value: "mission", label: "Mission / faith-based" },
  { value: "community", label: "Community" },
  { value: "international", label: "International" },
] as const;

export const REGIONS = [
  "Ahafo",
  "Ashanti",
  "Bono",
  "Bono East",
  "Central",
  "Eastern",
  "Greater Accra",
  "North East",
  "Northern",
  "Oti",
  "Savannah",
  "Upper East",
  "Upper West",
  "Volta",
  "Western",
  "Western North",
] as const;

export interface ProfileValues {
  name: string;
  short_name: string;
  school_type: string;
  ownership: string;
  motto: string;
  year_founded: string;
  email: string;
  phone: string;
  website: string;
  region: string;
  city: string;
  digital_address: string;
  street_address: string;
}

export type ProfileErrors = Partial<Record<keyof ProfileValues, string>>;

export const PROFILE_FIELDS: (keyof ProfileValues)[] = [
  "name",
  "short_name",
  "school_type",
  "ownership",
  "motto",
  "year_founded",
  "email",
  "phone",
  "website",
  "region",
  "city",
  "digital_address",
  "street_address",
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DIGITAL_ADDRESS = /^[A-Z]{2}-\d{3,4}-\d{3,4}$/;

export function validateProfile(
  values: ProfileValues,
  { draft, thisYear }: { draft: boolean; thisYear: number },
): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = values.name.trim();
  if (!draft && !name) errors.name = "Enter the school’s name.";
  else if (name && name.length < 2) errors.name = "Enter the school’s full name.";
  const email = values.email.trim();
  if (!draft && !email) errors.email = "Enter the school’s official email.";
  else if (email && !EMAIL.test(email))
    errors.email = "Enter an email address like info@school.edu.gh.";
  const phone = values.phone.trim();
  if (!draft && !phone) errors.phone = "Enter the school’s phone number.";
  else if (phone && !isGhanaPhone(phone)) errors.phone = "Enter a Ghana number, like 030 222 4580.";
  const founded = values.year_founded.trim();
  if (
    founded &&
    !(/^\d{4}$/.test(founded) && Number(founded) >= 1800 && Number(founded) <= thisYear)
  ) {
    errors.year_founded = "Enter the year the school was founded.";
  }
  const digital = values.digital_address.trim().toUpperCase();
  if (digital && !DIGITAL_ADDRESS.test(digital)) {
    errors.digital_address = "Use the GhanaPost GPS format, like GA-492-7781.";
  }
  const website = values.website.trim();
  if (website && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(website)) {
    errors.website = "Enter the full address, starting with https://";
  }
  return errors;
}

export function profileInput(values: ProfileValues): Record<string, string | number | null> {
  const founded = values.year_founded.trim();
  const phone = values.phone.trim();
  return {
    name: values.name.trim(),
    short_name: values.short_name.trim().toUpperCase(),
    school_type: values.school_type,
    ownership: values.ownership,
    motto: values.motto.trim(),
    year_founded: founded ? Number(founded) : null,
    email: values.email.trim().toLowerCase(),
    ...(phone ? { phone } : {}),
    website: values.website.trim(),
    region: values.region,
    city: values.city.trim(),
    digital_address: values.digital_address.trim().toUpperCase(),
    street_address: values.street_address.trim(),
  };
}

export function logoProblem(file: { name: string; type: string; size: number }): string | null {
  const svg = file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");
  const png = file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
  if (!svg && !png) return "Use a PNG or SVG file.";
  if (file.size > 1024 * 1024) return "Use a logo under 1 MB.";
  return null;
}
