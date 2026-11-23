"use client";

import { useState, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function FooterNewsletter() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) {
      return;
    }
    setSubmitted(true);
    setEmail("");
  };

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row"
      >
        <label htmlFor="footer-newsletter-email" className="sr-only">
          Email address for Japaika updates
        </label>
        <Input
          id="footer-newsletter-email"
          type="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (submitted) {
              setSubmitted(false);
            }
          }}
          placeholder="you@example.com"
          autoComplete="email"
          className="h-11 bg-card"
        />
        <Button type="submit" variant="default" size="lg" className="shrink-0">
          Subscribe
        </Button>
      </form>
      {submitted ? (
        <p role="status" className="text-xs font-medium text-success">
          Thank you. Newsletter subscriptions will be activated at store launch.
        </p>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground">
          We respect your privacy. Unsubscribe anytime.
        </p>
      )}
    </div>
  );
}
