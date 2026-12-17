"use client";

import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Mail,
  Phone,
  Save,
  ShieldAlert,
  User,
} from "lucide-react";
import {
  parseFormApiError,
  validateProfileForm,
} from "@/lib/profile-helpers";
import { useUpdateProfileMutation } from "@/hooks/use-profile";
import type { CustomerUser } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBanner } from "@/components/ui/status-banner";

export interface ProfileFormCardProps {
  user: CustomerUser;
  onSignOutAll: () => Promise<boolean>;
  isLoggingOut: boolean;
  isLoggingOutAll: boolean;
}

export function ProfileFormCard({
  user,
  onSignOutAll,
  isLoggingOut,
  isLoggingOutAll,
}: ProfileFormCardProps) {
  const initialFullName = user.fullName ?? "";
  const initialPhone = user.phone ?? "";

  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  const updateProfileMutation = useUpdateProfileMutation();

  const normalizedName = fullName.trim();
  const normalizedPhone = phone.trim();
  const isDirty =
    normalizedName !== initialFullName.trim() ||
    normalizedPhone !== initialPhone.trim();

  const handleReset = () => {
    setFullName(initialFullName);
    setPhone(initialPhone);
    setFieldErrors({});
    setFormError(null);
    setSuccessMessage(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSuccessMessage(null);

    if (!isDirty) {
      return;
    }

    const clientErrors = validateProfileForm({ fullName, phone });
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    const payload: { fullName?: string | null; phone?: string | null } = {};
    if (normalizedName !== initialFullName.trim()) {
      payload.fullName = normalizedName || null;
    }
    if (normalizedPhone !== initialPhone.trim()) {
      payload.phone = normalizedPhone || null;
    }

    try {
      await updateProfileMutation.mutateAsync(payload);
      setSuccessMessage("Your profile details have been updated.");
    } catch (error) {
      const parsed = parseFormApiError(error);
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.formError);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
      {/* Editable Profile Card */}
      <section
        aria-labelledby="profile-form-heading"
        className="space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-7 lg:col-span-7"
      >
        <div className="flex items-center gap-2.5 border-b border-border/75 pb-4">
          <User aria-hidden="true" className="size-5 text-accent" />
          <div>
            <h2
              id="profile-form-heading"
              className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
            >
              Personal Information
            </h2>
            <p className="text-xs text-muted-foreground">
              Keep your name and contact number up to date for smoother delivery
              coordination.
            </p>
          </div>
        </div>

        {successMessage ? (
          <StatusBanner variant="success">{successMessage}</StatusBanner>
        ) : null}

        {formError ? (
          <StatusBanner variant="error">{formError}</StatusBanner>
        ) : null}

        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          {/* Read-Only Verified Email */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="profile-email"
                className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
              >
                Email Address
              </label>
              {user.isEmailVerified ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-success">
                  <CheckCircle2 aria-hidden="true" className="size-3.5" />
                  <span>Verified</span>
                </span>
              ) : null}
            </div>
            <div className="relative flex items-center">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
              />
              <Input
                id="profile-email"
                type="email"
                value={user.email}
                readOnly
                disabled
                className="h-12 bg-surface-subtle/75 pl-10 text-muted-foreground"
              />
            </div>
          </div>

          {/* Full Name */}
          <div className="space-y-2">
            <label
              htmlFor="profile-full-name"
              className="block text-sm font-medium text-foreground"
            >
              Full Name
            </label>
            <Input
              id="profile-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              maxLength={120}
              placeholder="e.g., Ananya Sharma"
              value={fullName}
              disabled={updateProfileMutation.isPending}
              aria-invalid={Boolean(fieldErrors.fullName) || undefined}
              aria-describedby={
                fieldErrors.fullName ? "profile-full-name-error" : undefined
              }
              onChange={(event) => {
                setFullName(event.target.value);
                setSuccessMessage(null);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: "" }));
                }
              }}
              className="h-12"
            />
            {fieldErrors.fullName ? (
              <p
                id="profile-full-name-error"
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {fieldErrors.fullName}
              </p>
            ) : null}
          </div>

          {/* Phone */}
          <div className="space-y-2">
            <label
              htmlFor="profile-phone"
              className="block text-sm font-medium text-foreground"
            >
              Phone Number{" "}
              <span className="font-normal text-muted-foreground">
                (Optional)
              </span>
            </label>
            <div className="relative flex items-center">
              <Phone
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
              />
              <Input
                id="profile-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={20}
                placeholder="e.g., +91 98765 43210 or +1 415 555 0199"
                value={phone}
                disabled={updateProfileMutation.isPending}
                aria-invalid={Boolean(fieldErrors.phone) || undefined}
                aria-describedby={
                  fieldErrors.phone ? "profile-phone-error" : undefined
                }
                onChange={(event) => {
                  setPhone(event.target.value);
                  setSuccessMessage(null);
                  if (fieldErrors.phone) {
                    setFieldErrors((prev) => ({ ...prev, phone: "" }));
                  }
                }}
                className="h-12 pl-10"
              />
            </div>
            {fieldErrors.phone ? (
              <p
                id="profile-phone-error"
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {fieldErrors.phone}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              type="submit"
              size="lg"
              disabled={!isDirty || updateProfileMutation.isPending}
              isLoading={updateProfileMutation.isPending}
              className="min-h-11 gap-2 px-6"
            >
              <Save aria-hidden="true" className="size-4" />
              <span>Save Changes</span>
            </Button>

            {isDirty ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={updateProfileMutation.isPending}
                onClick={handleReset}
                className="min-h-11"
              >
                Reset
              </Button>
            ) : null}
          </div>
        </form>
      </section>

      {/* Right Column: Account Session */}
      <div className="lg:col-span-5">
        <section
          aria-labelledby="account-session-heading"
          className="space-y-4 rounded-2xl border border-border bg-card p-6 sm:p-7"
        >
          <div className="space-y-1">
            <h2
              id="account-session-heading"
              className="text-base font-semibold tracking-tight text-foreground sm:text-lg"
            >
              Account Session
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Signed in on a shared device? End your session across all browsers
              and devices at once.
            </p>
          </div>

          {!confirmLogoutAll ? (
            <Button
              type="button"
              variant="outline"
              size="default"
              disabled={isLoggingOut || isLoggingOutAll}
              onClick={() => setConfirmLogoutAll(true)}
              className="min-h-11 w-full gap-2"
            >
              <ShieldAlert aria-hidden="true" className="size-4" />
              <span>Sign Out From All Devices</span>
            </Button>
          ) : (
            <div
              role="region"
              aria-label="Confirm sign out from all devices"
              className="space-y-3 rounded-xl border border-destructive/30 bg-destructive-soft/60 p-4"
            >
              <p className="text-xs font-medium leading-relaxed text-foreground">
                This will sign you out on all browsers and devices immediately.
                Continue?
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  isLoading={isLoggingOutAll}
                  onClick={async () => {
                    const ok = await onSignOutAll();
                    if (!ok) {
                      setConfirmLogoutAll(false);
                    }
                  }}
                  className="min-h-10 flex-1"
                >
                  Confirm
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLoggingOutAll}
                  onClick={() => setConfirmLogoutAll(false)}
                  className="min-h-10"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
