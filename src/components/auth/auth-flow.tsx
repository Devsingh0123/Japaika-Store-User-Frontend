"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  MapPin,
  Package,
  RotateCw,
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

function AuthStatusBanners({
  step,
  reason,
  loggedOut,
  isAccountSuspended,
  suspendedMessage,
  formError,
  resendSuccessNote,
}: {
  step: "email" | "otp";
  reason?: string | null;
  loggedOut?: string | null;
  isAccountSuspended: boolean;
  suspendedMessage?: string | null;
  formError: string | null;
  resendSuccessNote: string | null;
}) {
  const showSessionExpired =
    reason === "session_expired" && !formError && !isAccountSuspended;
  const showLoggedOutOne =
    loggedOut === "1" && !formError && step === "email";
  const showLoggedOutAll =
    loggedOut === "all" && !formError && step === "email";

  if (
    !showSessionExpired &&
    !showLoggedOutOne &&
    !showLoggedOutAll &&
    !isAccountSuspended &&
    !formError &&
    !resendSuccessNote
  ) {
    return null;
  }

  return (
    <div className="mt-5 space-y-3">
      {showSessionExpired ? (
        <StatusBanner variant="warning" title="Session Expired">
          Please sign in again to continue.
        </StatusBanner>
      ) : null}

      {showLoggedOutOne ? (
        <StatusBanner variant="success">You have signed out.</StatusBanner>
      ) : null}

      {showLoggedOutAll ? (
        <StatusBanner variant="success">
          Signed out from all active devices.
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
  );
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
  const [emailError, setEmailError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [otpInvalidated, setOtpInvalidated] = useState(false);
  const [isSuspendedError, setIsSuspendedError] = useState(initialSuspended);
  const [resendSuccessNote, setResendSuccessNote] = useState<string | null>(
    null
  );
  const hasSubmittedVerifyRef = useRef(false);

  const isSending = requestOtpMutation.isPending;
  const isVerifying = verifyOtpMutation.isPending;
  const isAccountSuspended = isSuspendedError || authStatus === "suspended";
  const isCoolingDown = cooldownSeconds > 0;
  const expiryMinutes = Math.max(1, Math.round(expiresInSeconds / 60));
  const isCheckoutReturn =
    stripCountryPrefix(nextPath.split("?")[0] ?? "") === "/checkout";

  useEffect(() => {
    if (authStatus === "authenticated" && !hasSubmittedVerifyRef.current) {
      router.replace(nextPath);
    }
  }, [authStatus, nextPath, router]);

  useEffect(() => {
    if (!isCoolingDown) {
      return;
    }

    const timerId = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isCoolingDown]);

  const clearFeedback = () => {
    setEmailError(null);
    setOtpError(null);
    setFormError(null);
    setResendSuccessNote(null);
  };

  const handleRequestOtp = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    clearFeedback();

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
      const resolvedEmail = response.email || normalized;
      setSubmittedEmail(resolvedEmail);
      setEmailInput(resolvedEmail);
      setExpiresInSeconds(
        response.expiresInSeconds || DEFAULT_OTP_EXPIRY_SECONDS
      );
      setCooldownSeconds(
        response.resendCooldownSeconds || DEFAULT_OTP_COOLDOWN_SECONDS
      );
      setOtp("");
      setOtpInvalidated(false);

      if (step === "otp") {
        setResendSuccessNote("A fresh code has been sent to your inbox.");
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
        setStep("otp");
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
    clearFeedback();

    const cleanOtp = sanitizeOtpInput(otp);
    if (cleanOtp.length !== OTP_LENGTH) {
      setOtpError("Please enter all 6 digits.");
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
    setOtpInvalidated(false);
    clearFeedback();
  };

  const heading =
    step === "otp"
      ? "Enter Your Code"
      : isCheckoutReturn
        ? "Complete Your Order"
        : "Sign In";

  const subtitle =
    step === "otp"
      ? `We sent a ${OTP_LENGTH}-digit code to ${submittedEmail}.`
      : isCheckoutReturn
        ? "Confirm your email with a one-time code to return straight to checkout."
        : "We’ll email you a one-time code to sign in or create your account.";

  return (
    <section className="flex min-h-[calc(100svh-var(--site-header-height)-2rem)] items-center bg-background py-10 sm:py-14 lg:py-20">
      <Container>
        <div className="mx-auto grid max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border border-border/80 bg-card shadow-[0_24px_64px_-34px_rgba(26,35,50,0.2)] lg:grid-cols-12">
          {/* Right Form Panel (first on mobile so form stays above the fold) */}
          <div className="order-1 flex flex-col justify-center p-7 sm:p-10 lg:order-2 lg:col-span-7 lg:p-12 xl:p-14">
            <div className="mx-auto w-full max-w-md">
              <div>
                <h1 className="font-editorial text-3xl leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[2.35rem]">
                  {heading}
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {subtitle}
                </p>
              </div>

              <AuthStatusBanners
                step={step}
                reason={reason}
                loggedOut={loggedOut}
                isAccountSuspended={isAccountSuspended}
                suspendedMessage={suspendedMessage}
                formError={formError}
                resendSuccessNote={resendSuccessNote}
              />

              {step === "email" ? (
                <form
                  noValidate
                  onSubmit={handleRequestOtp}
                  className="mt-8 space-y-5"
                >
                  <div className="space-y-2">
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground"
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
                      placeholder="you@example.com"
                      value={emailInput}
                      aria-invalid={Boolean(emailError) || undefined}
                      aria-describedby={
                        emailError ? "auth-email-error" : undefined
                      }
                      disabled={isSending}
                      onChange={(event) => {
                        setEmailInput(event.target.value);
                        if (emailError) {
                          setEmailError(null);
                        }
                      }}
                      className="h-12 rounded-xl bg-surface-subtle/35 text-base transition-colors focus-visible:bg-card sm:text-sm"
                    />
                    {emailError ? (
                      <p
                        id="auth-email-error"
                        role="alert"
                        className="text-xs font-medium text-destructive"
                      >
                        {emailError}
                      </p>
                    ) : null}
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    isLoading={isSending}
                    className="group h-12 w-full gap-2 rounded-xl text-sm font-semibold"
                  >
                    <span>Send Sign-In Code</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </Button>

                  <div className="border-t border-border/65 pt-5 text-center">
                    <Link
                      href={localizePath("/products", country)}
                      className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                    >
                      Explore the Collection
                    </Link>
                  </div>
                </form>
              ) : (
                <form
                  noValidate
                  onSubmit={handleVerifyOtp}
                  className="mt-8 space-y-5"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                        6-Digit Code
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        Expires in {expiryMinutes} min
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
                    className="h-12 w-full rounded-xl text-sm font-semibold"
                  >
                    Verify &amp; Sign In
                  </Button>

                  <div className="flex items-center justify-between gap-2 border-t border-border/65 pt-5 text-xs">
                    <button
                      type="button"
                      onClick={handleBackToEmail}
                      disabled={isVerifying || isSending}
                      className="inline-flex min-h-8 items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                    >
                      <ArrowLeft aria-hidden="true" className="size-3.5" />
                      <span>Change email</span>
                    </button>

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
                          "inline-flex min-h-8 items-center gap-1.5 font-semibold text-primary transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                          (isSending || isVerifying) && "opacity-50"
                        )}
                      >
                        <RotateCw
                          aria-hidden="true"
                          className={cn("size-3.5", isSending && "animate-spin")}
                        />
                        <span>{isSending ? "Sending..." : "Send again"}</span>
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Left Neelam Ink Editorial Panel */}
          <aside className="relative order-2 flex flex-col justify-between overflow-hidden bg-primary p-7 text-primary-foreground sm:p-10 lg:order-1 lg:col-span-5 lg:p-11">
            {/* Subtle Emblem Watermark */}
            <Image
              src={siteConfig.brandAssets.emblem}
              alt=""
              aria-hidden="true"
              width={280}
              height={280}
              className="pointer-events-none absolute -right-16 -bottom-16 size-64 object-contain opacity-[0.05]"
            />

            <div className="relative space-y-7">
              <div className="inline-flex items-center gap-2.5">
                <Image
                  src={siteConfig.brandAssets.emblem}
                  alt=""
                  aria-hidden="true"
                  width={30}
                  height={30}
                  className="size-7.5 shrink-0 object-contain"
                />
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                  {siteConfig.name}
                </span>
              </div>

              <div className="space-y-3">
                <h2 className="font-editorial text-[2rem] leading-[1.08] tracking-[-0.015em] text-primary-foreground sm:text-[2.25rem]">
                  Sacred Craft, Made Personal.
                </h2>
                <p className="max-w-xs text-sm leading-relaxed text-primary-foreground/78">
                  Manage your orders, delivery details, and curated wishlist in
                  one quiet place.
                </p>
              </div>

              <ul className="space-y-4.5 border-t border-white/12 pt-6 text-sm">
                <li className="flex items-start gap-3.5">
                  <Package
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-gold"
                  />
                  <div>
                    <p className="font-medium text-primary-foreground">
                      Order &amp; Shipment Tracking
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-primary-foreground/72">
                      Follow every piece from confirmation to your doorstep.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <MapPin
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-gold"
                  />
                  <div>
                    <p className="font-medium text-primary-foreground">
                      Saved Delivery Addresses
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-primary-foreground/72">
                      Keep your preferred addresses ready for faster checkout.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <Bookmark
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-gold"
                  />
                  <div>
                    <p className="font-medium text-primary-foreground">
                      Curated Wishlist
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-primary-foreground/72">
                      Save favorite gemstones and sacred pieces to revisit
                      anytime.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="relative mt-9 border-t border-white/12 pt-5 text-xs text-primary-foreground/70">
              Need assistance?{" "}
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                className="font-medium text-gold underline underline-offset-4 transition-colors hover:text-gold-hover"
              >
                {siteConfig.supportEmail}
              </a>
            </div>
          </aside>
        </div>
      </Container>
    </section>
  );
}
