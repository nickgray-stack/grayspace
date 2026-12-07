"use client";

import { useRef, useState } from "react";
import { EMAIL } from "@/lib/contact";

// Posts to /api/contact. States: idle → sending → sent | error (with field messages).
export default function ContactForm() {
  const [state, setState] = useState("idle");
  const [fields, setFields] = useState({});
  const [error, setError] = useState("");
  const startedAt = useRef(Date.now());
  const formRef = useRef(null);

  async function onSubmit(e) {
    e.preventDefault();
    if (state === "sending") return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setState("sending");
    setFields({});
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, t: startedAt.current }),
      });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok) {
        setState("sent");
        return;
      }
      if (out.fields) {
        setFields(out.fields);
        const first = Object.keys(out.fields)[0];
        formRef.current?.querySelector(`[name="${first}"]`)?.focus();
      } else if (out.error === "rate_limited") {
        setError("That's a few messages in a row. Please try again in a few minutes, or email me directly.");
      } else {
        setError("Something went wrong sending that. Please email me directly instead.");
      }
      setState("error");
    } catch {
      setError("Something went wrong sending that. Please email me directly instead.");
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div className="cform csent" role="status" aria-live="polite">
        <p className="csent-h">Thanks, message sent.</p>
        <p className="csent-p">I'll reply to you by email, usually within a couple of days.</p>
      </div>
    );
  }

  const err = (k) =>
    fields[k] ? (
      <span className="ferr" id={`c-${k}-err`}>
        {fields[k]}
      </span>
    ) : null;
  const aria = (k) => (fields[k] ? { "aria-invalid": true, "aria-describedby": `c-${k}-err` } : {});

  return (
    <form ref={formRef} className="cform r" onSubmit={onSubmit} noValidate>
      <div className={"field" + (fields.name ? " bad" : "")}>
        <label htmlFor="c-name">Name</label>
        <input id="c-name" name="name" type="text" autoComplete="name" maxLength={120} required {...aria("name")} />
        {err("name")}
      </div>
      <div className={"field" + (fields.email ? " bad" : "")}>
        <label htmlFor="c-email">Email</label>
        <input id="c-email" name="email" type="email" autoComplete="email" maxLength={200} required {...aria("email")} />
        {err("email")}
      </div>
      <div className={"field" + (fields.message ? " bad" : "")}>
        <label htmlFor="c-message">About the project</label>
        <textarea id="c-message" name="message" rows={4} maxLength={5000} required {...aria("message")} />
        {err("message")}
      </div>
      {/* Honeypot: hidden from people and screen readers, bots fill it in. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="c-company">Company</label>
        <input id="c-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <button className="cbtn submit" type="submit" disabled={state === "sending"} aria-busy={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send enquiry"}
      </button>
      {error ? (
        <p className="cerr" role="alert">
          {error.replace(" directly", "")}{" "}
          <a href={"mailto:" + EMAIL}>{EMAIL}</a>
        </p>
      ) : null}
    </form>
  );
}
