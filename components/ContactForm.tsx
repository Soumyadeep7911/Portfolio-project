"use client";
import type { FormEvent } from "react";
import { SITE } from "../lib/content";

/**
 * No backend: submitting opens the visitor's email app with the message filled in.
 * To receive messages directly, swap onSubmit for a POST to Formspree or a Resend API route.
 */
export default function ContactForm() {
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") || "").trim().slice(0, 100);
    const email = String(f.get("email") || "").trim().slice(0, 254);
    const message = String(f.get("message") || "").trim().slice(0, 2000);
    if (!name || !email || !message) return;
    const subject = `Portfolio message from ${name}`;
    const body = `${message}\n\n${name} (${email})`;
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form className="form" onSubmit={onSubmit}>
      <label>
        <span>NAME</span>
        <input name="name" type="text" autoComplete="name" maxLength={100} required />
      </label>
      <label>
        <span>EMAIL</span>
        <input name="email" type="email" autoComplete="email" maxLength={254} required />
      </label>
      <label>
        <span>MESSAGE</span>
        <textarea name="message" rows={5} maxLength={2000} required />
      </label>
      <button type="submit" className="btn">
        SEND MESSAGE ↗
      </button>
    </form>
  );
}
