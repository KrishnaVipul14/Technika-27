"use client";

import { useEffect, useRef, useState } from "react";
import { Mail, Send, AlertCircle, CheckCircle } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import {
  INPUT_LIMITS,
  cleanEmail,
  cleanText,
  cleanTyping,
  cooldownRemaining,
  honeypotProps,
  isHoneypotFilled,
  isValidEmail,
  isValidName,
  startCooldown,
} from "@/lib/input-safety";

const CATEGORIES = ["participation", "college-delegation", "partnership", "visit", "other"] as const;
const MESSAGE_MIN = 10;
const COOLDOWN_SECONDS = 60;
const TYPING_LIMITS = {
  name: INPUT_LIMITS.name,
  email: INPUT_LIMITS.email,
  category: 40,
  message: INPUT_LIMITS.message,
} as const;

type FormState = "idle" | "submitting" | "success" | "error";

const FIELD_CLS =
  "w-full rounded-lg border border-[#e6c99b]/30 bg-[#291b10]/85 px-3.5 py-2.5 text-[14px] text-[#faf2e1] placeholder:text-[#ccb48f]/65 outline-none transition focus:border-[#f2d6a2] focus:bg-[#332216] disabled:opacity-60";

const LABEL_CLS =
  "text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f2dfc0]";

export function ContactForm() {
  const [state, setState] = useState<FormState>("idle");
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    category: "",
    message: "",
  });
  const resetTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = e.currentTarget;
    if (!(name in TYPING_LIMITS)) return;
    if (error) setError("");
    const key = name as keyof typeof TYPING_LIMITS;
    setFormData((prev) => ({
      ...prev,
      [key]: cleanTyping(value, TYPING_LIMITS[key], key === "message"),
    }));
  };

  /** Returns cleaned values, or null after setting an error message. */
  const validateForm = () => {
    const cleaned = {
      name: cleanText(formData.name, { max: INPUT_LIMITS.name }),
      email: cleanEmail(formData.email),
      category: formData.category,
      message: cleanText(formData.message, { max: INPUT_LIMITS.message, multiline: true }),
    };
    if (!isValidName(cleaned.name)) {
      setError("Please enter your name");
      return null;
    }
    if (!cleaned.email) {
      setError("Please enter your email");
      return null;
    }
    if (!isValidEmail(cleaned.email)) {
      setError("Please enter a valid email address");
      return null;
    }
    if (!(CATEGORIES as readonly string[]).includes(cleaned.category)) {
      setError("Please select an enquiry category");
      return null;
    }
    if (cleaned.message.length < MESSAGE_MIN) {
      setError(
        cleaned.message
          ? `Please write a little more (at least ${MESSAGE_MIN} characters)`
          : "Please enter your message",
      );
      return null;
    }
    return cleaned;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === "submitting") return;
    setError("");

    // Bots fill the hidden field: pretend success without storing anything.
    if (isHoneypotFilled(e.currentTarget as HTMLFormElement)) {
      setState("success");
      return;
    }

    const wait = cooldownRemaining("contact", COOLDOWN_SECONDS);
    if (wait > 0) {
      setError(`Please wait ${wait}s before sending another message`);
      return;
    }

    const cleaned = validateForm();
    if (!cleaned) return;

    setState("submitting");

    try {
      const client = getSupabase();
      if (!client) throw new Error("Supabase client not available");

      const { error: insertError } = await client
        .from("contact_submissions")
        .insert({
          name: cleaned.name,
          email: cleaned.email,
          category: cleaned.category,
          message: cleaned.message,
          created_at: new Date().toISOString(),
        });

      if (insertError) throw insertError;

      startCooldown("contact");
      setState("success");
      setFormData({ name: "", email: "", category: "", message: "" });

      // Reset success state after 4 seconds
      resetTimer.current = window.setTimeout(() => setState("idle"), 4000);
    } catch {
      // Never surface raw database errors to visitors.
      setError("Failed to send message. Please try again in a moment.");
      setState("error");
    }
  };

  return (
    <form
      className="flex flex-col gap-5 text-[#eadbc0]"
      onSubmit={handleSubmit}
      aria-labelledby="contact-form-title"
    >
      <div className="flex items-start gap-3.5 border-b border-[#e6c99b]/20 pb-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e6c99b]/30 bg-[#291b10]/70 text-[#f3d9a4]">
          <Mail size={19} strokeWidth={1.3} aria-hidden="true" />
        </span>
        <div>
          <h2
            id="contact-form-title"
            className="font-serif text-2xl font-semibold leading-tight text-[#faf2e1] sm:text-[1.7rem]"
          >
            Send us an owl
          </h2>
          <p className="mt-0.5 text-[13px] text-[#e0cca9]">
            We read every message and will respond via email.
          </p>
        </div>
      </div>

      {error && (
        <div
          className="flex items-center gap-2.5 rounded-lg border border-red-300/40 bg-[#471616]/90 px-3.5 py-2.5 text-[13px] text-red-100"
          role="alert"
        >
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {state === "success" && (
        <div
          className="flex items-center gap-2.5 rounded-lg border border-emerald-300/40 bg-[#153620]/90 px-3.5 py-2.5 text-[13px] text-emerald-100"
          role="status"
        >
          <CheckCircle size={16} className="shrink-0" />
          <span>Message sent! We&apos;ll be in touch shortly.</span>
        </div>
      )}

      <fieldset
        disabled={state === "submitting"}
        className="flex flex-col gap-4 border-none p-0"
      >
        <input {...honeypotProps} defaultValue="" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-name" className={LABEL_CLS}>
              Your Name
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="As you would sign a letter"
              autoComplete="name"
              maxLength={INPUT_LIMITS.name}
              required
              className={FIELD_CLS}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="contact-email" className={LABEL_CLS}>
              Email Address
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="For our owl post reply"
              autoComplete="email"
              maxLength={INPUT_LIMITS.email}
              required
              className={FIELD_CLS}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="contact-category" className={LABEL_CLS}>
            Enquiry Category
          </label>
          <select
            id="contact-category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
            className={FIELD_CLS}
          >
            <option value="" className="bg-[#24170e] text-[#faf2e1]">
              — Choose a category —
            </option>
            <option
              value="participation"
              className="bg-[#24170e] text-[#faf2e1]"
            >
              Event Participation
            </option>
            <option
              value="college-delegation"
              className="bg-[#24170e] text-[#faf2e1]"
            >
              College Delegation
            </option>
            <option
              value="partnership"
              className="bg-[#24170e] text-[#faf2e1]"
            >
              Partnership &amp; Sponsorship
            </option>
            <option value="visit" className="bg-[#24170e] text-[#faf2e1]">
              Campus Visit
            </option>
            <option value="other" className="bg-[#24170e] text-[#faf2e1]">
              Other Enquiry
            </option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="contact-message" className={LABEL_CLS}>
              Your Message
            </label>
            <span className="text-[11px] tracking-[0.06em] text-[#dec7a2] tabular-nums">
              {formData.message.length} chars
            </span>
          </div>
          <textarea
            id="contact-message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Tell us what's on your mind..."
            rows={5}
            minLength={MESSAGE_MIN}
            maxLength={INPUT_LIMITS.message}
            required
            className={`${FIELD_CLS} resize-y`}
          />
        </div>

        <button
          type="submit"
          className="mt-1 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[linear-gradient(120deg,#7c2d23,#4f1814)] px-6 py-3 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#faf2e1] shadow-[0_6px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,224,180,0.22)] transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 sm:w-fit"
          disabled={state === "submitting" || state === "success"}
          aria-busy={state === "submitting"}
        >
          {state === "submitting" ? (
            <>Sending...</>
          ) : state === "success" ? (
            <>Message sent ✓</>
          ) : (
            <>
              <Send size={15} /> Send Message
            </>
          )}
        </button>
      </fieldset>

      <p className="text-[11.5px] text-[#dec7a2]">
        Your message will be stored securely and used only to respond to your
        enquiry.
      </p>
    </form>
  );
}
