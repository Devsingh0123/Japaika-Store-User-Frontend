"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Compass,
  Mail,
  RotateCw,
  ShieldCheck,
} from "lucide-react";
import {
  DEFAULT_OTP_COOLDOWN_SECONDS,
  DEFAULT_OTP_EXPIRY_SECONDS,
  OTP_LENGTH,
  formatCountdown,
  normalizeAuthEmail,
  parseAuthError,
  sanitizeOtpInput,
  validateEmailInput,
} from "@/lib/auth-helpers";
import {
  DEFAULT_COUNTRY,
  localizePath,
  stripCountryPrefix,
  type MarketCountry,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
  useAuthSession,
  useRequestOtpMutation,
  useVerifyOtpMutation,
} from "@/hooks/use-auth";
import { OtpCodeInput } from "@/components/auth/otp-code-input";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Input } from "@/components/ui/input";
import { StatusBanner } from "@/components/ui/status-banner";

export interface AuthFlowProps {
  country?: MarketCountry;
  nextPath: string;
  reason?: string | null;
  loggedOut?: string | null;
  initialSuspended?: boolean;
}

export function AuthFlow({
  country = DEFAULT_COUNTRY,
  nextPath,
  reason,
  loggedOut,
  initialSuspended = false,
}: AuthFlowProps) {
  const router = useRouter();
  const { status: authStatus, suspendedMessage } = useAuthSession();
  const requestOtpMutation = useRequestOtpMutation();
  const verifyOtpMutation = useVerifyOtpMutation();

  const [step, setStep] = useState<"email" | "otp">("email");
  const [emailInput, setEmailInput] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [expiresInSeconds, setExpiresInSeconds] = useState(
    DEFAULT_OTP_EXPIRY_SECONDS
  );
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const isSending = requestOtpMutation.isPending;
  const isVerifying = verifyOtpMutation.isPending;

  const [emailError, setEmailError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [otpInvalidated, setOtpInvalidated] = useState(false);
  const [isSuspendedError, setIsSuspendedError] = useState(initialSuspended);
  const [resendSuccessNote, setResendSuccessNote] = useState<string | null>(
    null
  );
  const hasSubmittedVerifyRef = useRef(false);

  // Redirect cleanly if client session restoration recovers an active session
  useEffect(() => {
    if (authStatus === "authenticated" && !hasSubmittedVerifyRef.current) {
      router.replace(nextPath);
    }
  }, [authStatus, nextPath, router]);

  // Countdown timer for OTP resend cooldown
  const isCoolingDown = cooldownSeconds > 0;
  useEffect(() => {
    if (!isCoolingDown) {
      return;
    }

    const timerId = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isCoolingDown]);

  const isAccountSuspended =
    isSuspendedError || authStatus === "suspended";

  const handleRequestOtp = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setEmailError(null);
    setOtpError(null);
    setFormError(null);
    setResendSuccessNote(null);

    const candidateEmail = step === "otp" ? submittedEmail : emailInput;
    const validationError = validateEmailInput(candidateEmail);
    if (validationError) {
      setEmailError(validationError);
      return;
    }

    const normalized = normalizeAuthEmail(candidateEmail);

    try {
      const response = await requestOtpMutation.mutateAsync({
        email: normalized,
      });
      setSubmittedEmail(response.email || normalized);
      setEmailInput(response.email || normalized);
      setExpiresInSeconds(
        response.expiresInSeconds || DEFAULT_OTP_EXPIRY_SECONDS
      );
      setCooldownSeconds(
        response.resendCooldownSeconds || DEFAULT_OTP_COOLDOWN_SECONDS
      );
      setOtp("");
      setOtpInvalidated(false);

      if (step === "otp") {
        setResendSuccessNote("A fresh 6-digit code has been sent to your email.");
      } else {
        setStep("otp");
      }
    } catch (error) {
      const parsed = parseAuthError(error);
      if (parsed.isSuspended) {
        setIsSuspendedError(true);
      }
      if (parsed.retryAfterSeconds !== null) {
        setCooldownSeconds(parsed.retryAfterSeconds);
        setSubmittedEmail(normalized);
        if (step === "email") {
          setStep("otp");
        }
      }
      if (parsed.field === "email") {
        setEmailError(parsed.message);
      } else {
        setFormError(parsed.message);
      }
    }
  };

  const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOtpError(null);
    setFormError(null);
    setResendSuccessNote(null);

    const cleanOtp = sanitizeOtpInput(otp);
    if (cleanOtp.length !== OTP_LENGTH) {
      setOtpError("Please enter all 6 digits of your verification code.");
      return;
    }

    try {
      hasSubmittedVerifyRef.current = true;
      const result = await verifyOtpMutation.mutateAsync({
        email: submittedEmail,
        otp: cleanOtp,
      });

      const accountPath = localizePath("/account", country);
      const destination =
        result.isNewUser && nextPath === accountPath
          ? `${accountPath}?welcome=1`
          : nextPath;
      router.replace(destination);
    } catch (error) {
      hasSubmittedVerifyRef.current = false;
      const parsed = parseAuthError(error);
      if (parsed.isSuspended) {
        setIsSuspendedError(true);
      }
      if (parsed.shouldResetOtp) {
        setOtp("");
        setOtpInvalidated(true);
      }
      if (parsed.field === "otp") {
        setOtpError(parsed.message);
      } else {
        setFormError(parsed.message);
      }
    }
  };

  const handleBackToEmail = () => {
    setStep("email");
    setOtp("");
    setOtpError(null);
    setFormError(null);
    setResendSuccessNote(null);
    setOtpInvalidated(false);
  };

  const expiryMinutes = Math.max(1, Math.round(expiresInSeconds / 60));
  const isCheckoutReturn =
    stripCountryPrefix(nextPath.split("?")[0] ?? "") === "/checkout";

  return (
    <Container className="py-8 sm:py-12 lg:py-16">
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-10">
        {/* Interactive Auth Card (appears first on mobile so form stays above the fold) */}
        <div className="order-1 lg:order-2 lg:col-span-7">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8 lg:p-10">
            {/* Header */}
            <div className="mb-6 border-b border-border/80 pb-5">
              <h1 className="font-editorial text-3xl leading-[1.1] text-foreground sm:text-4xl">
                {step === "otp"
                  ? "Enter Verification Code"
                  : isCheckoutReturn
                    ? "Sign In to Continue Checkout"
                    : "Sign In"}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {step === "otp"
                  ? `We sent a ${OTP_LENGTH}-digit code to your inbox.`
                  : isCheckoutReturn
                    ? "Enter your email for a quick 6-digit code. Your items are saved and you'll return straight to checkout."
                    : "Enter your email to receive a 6-digit code. New accounts are created automatically."}
              </p>
            </div>

            {/* Contextual Status & Security Banners */}
            <div className="space-y-4">
              {reason === "session_expired" && !formError && !isAccountSuspended ? (
                <StatusBanner variant="warning" title="Session Expired">
                  Your session has ended for security. Please sign in again to
                  continue.
                </StatusBanner>
              ) : null}

              {loggedOut === "1" && !formError && step === "email" ? (
                <StatusBanner variant="success">
                  You have signed out cleanly.
                </StatusBanner>
              ) : null}

              {loggedOut === "all" && !formError && step === "email" ? (
                <StatusBanner variant="success">
                  You have been signed out from all active devices.
                </StatusBanner>
              ) : null}

              {isAccountSuspended ? (
                <StatusBanner variant="error" title="Account Suspended">
                  <p>
                    {suspendedMessage ||
                      formError ||
                      "Your customer account is currently suspended."}
                  </p>
                  <p className="mt-1.5">
                    Need help? Contact{" "}
                    <a
                      href={`mailto:${siteConfig.supportEmail}?subject=Account%20Assistance`}
                      className="font-semibold underline underline-offset-4"
                    >
                      {siteConfig.supportEmail}
                    </a>
                    .
                  </p>
                </StatusBanner>
              ) : formError ? (
                <StatusBanner variant="error">{formError}</StatusBanner>
              ) : null}

              {resendSuccessNote ? (
                <StatusBanner variant="success">{resendSuccessNote}</StatusBanner>
              ) : null}
            </div>

            {step === "email" ? (
              <form
                noValidate
                onSubmit={handleRequestOtp}
                className="mt-6 space-y-5"
              >
                <div className="space-y-2">
                  <label
                    htmlFor="auth-email"
                    className="block text-sm font-medium text-foreground"
                  >
                    Email Address
                  </label>
                  <Input
                    id="auth-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    maxLength={255}
                    placeholder="ananya@example.com"
                    value={emailInput}
                    aria-invalid={Boolean(emailError) || undefined}
                    aria-describedby={
                      emailError ? "auth-email-error" : "auth-email-hint"
                    }
                    disabled={isSending}
                    onChange={(event) => {
                      setEmailInput(event.target.value);
                      if (emailError) {
                        setEmailError(null);
                      }
                    }}
                    className="h-12 text-base sm:text-sm"
                  />

                  {emailError ? (
                    <p
                      id="auth-email-error"
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {emailError}
                    </p>
                  ) : (
                    <p
                      id="auth-email-hint"
                      className="text-xs leading-relaxed text-muted-foreground"
                    >
                      No password required. New email addresses automatically
                      create a verified customer account.
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  isLoading={isSending}
                  className="h-12 w-full gap-2 text-sm font-semibold"
                >
                  <span>Send 6-Digit Code</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Button>

                <div className="flex items-center justify-end pt-2 text-xs text-muted-foreground">
                  <Link
                    href={localizePath("/products", country)}
                    className="font-medium text-foreground/80 underline-offset-4 hover:text-accent hover:underline"
                  >
                    Continue Browsing
                  </Link>
                </div>
              </form>
            ) : (
              <form
                noValidate
                onSubmit={handleVerifyOtp}
                className="mt-6 space-y-5"
              >
                {/* Destination Email Pill & Back Trigger */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/70 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Mail
                      aria-hidden="true"
                      className="size-4 shrink-0 text-accent"
                    />
                    <span className="truncate text-sm font-medium text-foreground">
                      {submittedEmail}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleBackToEmail}
                    disabled={isVerifying || isSending}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-semibold text-primary underline-offset-4 transition-colors hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    <ArrowLeft aria-hidden="true" className="size-3.5" />
                    <span>Change email</span>
                  </button>
                </div>

                {/* 6-Digit Tactile OTP Input */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      Verification Code
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock aria-hidden="true" className="size-3.5" />
                      <span>Expires in {expiryMinutes} min</span>
                    </span>
                  </div>

                  <OtpCodeInput
                    value={otp}
                    onChange={(next) => {
                      setOtp(next);
                      if (otpError) {
                        setOtpError(null);
                      }
                    }}
                    disabled={isVerifying || otpInvalidated}
                    hasError={Boolean(otpError)}
                    errorId="auth-otp-error"
                  />

                  {otpError ? (
                    <p
                      id="auth-otp-error"
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {otpError}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  isLoading={isVerifying}
                  disabled={
                    sanitizeOtpInput(otp).length !== OTP_LENGTH ||
                    otpInvalidated ||
                    isSending
                  }
                  className="h-12 w-full text-sm font-semibold"
                >
                  Verify &amp; Continue
                </Button>

                {/* Resend Cooldown Control */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/75 pt-4 text-xs">
                  <span className="text-muted-foreground">
                    Didn&apos;t receive the email? Check spam or resend.
                  </span>

                  {cooldownSeconds > 0 ? (
                    <span
                      aria-live="polite"
                      className="font-medium text-muted-foreground tabular-nums"
                    >
                      Resend in {formatCountdown(cooldownSeconds)}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleRequestOtp()}
                      disabled={isSending || isVerifying}
                      className={cn(
                        "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 font-semibold text-primary transition-colors hover:bg-secondary hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                        (isSending || isVerifying) && "opacity-50"
                      )}
                    >
                      <RotateCw
                        aria-hidden="true"
                        className={cn("size-3.5", isSending && "animate-spin")}
                      />
                      <span>{isSending ? "Sending..." : "Resend Code"}</span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Brand Editorial Panel (secondary below on mobile, left panel on desktop) */}
        <aside className="order-2 flex flex-col justify-between rounded-2xl bg-primary p-6 text-primary-foreground sm:p-8 lg:order-1 lg:col-span-5 lg:p-10">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2.5">
              <Image
                src={siteConfig.brandAssets.emblem}
                alt="Japaika emblem"
                width={32}
                height={32}
                className="size-8 shrink-0"
              />
              <span className="text-sm font-semibold uppercase tracking-[0.14em] text-gold">
                {siteConfig.fullName}
              </span>
            </div>

            <div className="space-y-3">
              <h2 className="font-editorial text-3xl leading-[1.1] text-primary-foreground sm:text-4xl">
                Welcome to the Japaika Atelier
              </h2>
              <p className="text-sm leading-relaxed text-primary-foreground/80">
                Sign in with a one-time email verification code—no password to
                remember, and new accounts are created automatically.
              </p>
            </div>

            <ul className="space-y-4 pt-2 text-sm text-primary-foreground/85">
              <li className="flex items-start gap-3">
                <Mail
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-gold"
                />
                <span>
                  <strong className="font-medium text-primary-foreground">
                    Passwordless Sign-In:
                  </strong>{" "}
                  One quick 6-digit email code for both new and returning
                  customers.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-gold"
                />
                <span>
                  <strong className="font-medium text-primary-foreground">
                    Saved Addresses &amp; Tracking:
                  </strong>{" "}
                  Save your delivery details once and track every order and
                  invoice from your account.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Compass
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-gold"
                />
                <span>
                  <strong className="font-medium text-primary-foreground">
                    Seamless Checkout:
                  </strong>{" "}
                  Your cart and selected pieces stay ready so you can pick up
                  right where you left off.
                </span>
              </li>
            </ul>
          </div>

          <div className="mt-8 border-t border-primary-foreground/15 pt-5 text-xs leading-relaxed text-primary-foreground/70">
            Need help signing in? Write to{" "}
            <a
              href={`mailto:${siteConfig.supportEmail}`}
              className="font-medium text-gold underline underline-offset-4 hover:text-gold-hover"
            >
              {siteConfig.supportEmail}
            </a>{" "}
            ({siteConfig.supportHours}).
          </div>
        </aside>
      </div>
    </Container>
  );
}
