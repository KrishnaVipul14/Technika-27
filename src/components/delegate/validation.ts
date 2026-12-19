import type { DelegateDetails } from "@/lib/delegate/status";
import {
  INPUT_LIMITS,
  cleanEmail,
  cleanText,
  cleanTyping,
  isValidEmail,
  isValidName,
  isValidPhone,
  normalizePhone,
  sanitizePhoneTyping,
} from "@/lib/input-safety";

export type DetailErrors = Partial<Record<keyof DelegateDetails, string>>;

/** Keeps digits, spaces, `+`, `-` and parentheses while typing a phone number. */
export const sanitizePhoneInput = sanitizePhoneTyping;

/** Strips control/invisible characters and caps length while typing. */
export const sanitizeTextInput = (value: string, field: "name" | "college") =>
  cleanTyping(value, field === "name" ? INPUT_LIMITS.name : INPUT_LIMITS.college);

/** Cleans and validates delegate details; `cleaned` is safe to send. */
export function validateDetails(
  details: Partial<DelegateDetails>,
  { requireEmail = false }: { requireEmail?: boolean } = {},
): { errors: DetailErrors; cleaned: DelegateDetails } {
  const cleaned: DelegateDetails = {
    name: cleanText(details.name, { max: INPUT_LIMITS.name }),
    email: cleanEmail(details.email),
    phone: normalizePhone(details.phone),
    college: cleanText(details.college, { max: INPUT_LIMITS.college }),
  };
  const errors: DetailErrors = {};

  if (!isValidName(cleaned.name)) errors.name = "Please enter your full name.";
  if (!isValidPhone(cleaned.phone)) {
    errors.phone = "Please enter a valid phone number (10–15 digits).";
  }
  if (cleaned.college.length < 2) errors.college = "Please enter your college / institute.";
  if (requireEmail && !isValidEmail(cleaned.email)) {
    errors.email = "Your account email is missing. Please sign in again.";
  }
  return { errors, cleaned };
}
