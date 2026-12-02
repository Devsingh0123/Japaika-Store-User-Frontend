"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Save,
  User,
} from "lucide-react";
import { formatAuthTimestamp } from "@/lib/auth-helpers";
import {
  formatAddressRegionLine,
  getAddressLabelDisplay,
  parseFormApiError,
  validateProfileForm,
} from "@/lib/profile-helpers";
import { useUpdateProfileMutation } from "@/hooks/use-profile";
import type { CustomerUser } from "@/types/auth";
import type { CustomerAddress } from "@/types/profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBanner } from "@/components/ui/status-banner";

export interface ProfileFormCardProps {
  user: CustomerUser;
  defaultAddress: CustomerAddress | null;
  onManageAddresses: () => void;
}

export function ProfileFormCard({
  user,
  defaultAddress,
  onManageAddresses,
}: ProfileFormCardProps) {
  const initialFullName = user.fullName ?? "";
  const initialPhone = user.phone ?? "";

  const [fullName, setFullName] = useState(initialFullName);
  const [phone, setPhone] = useState(initialPhone);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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

  const memberSince = formatAuthTimestamp(user.createdAt);
  const lastLogin = formatAuthTimestamp(user.lastLoginAt);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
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
            <p className="text-xs text-muted-foreground">
              Your email is used for passwordless OTP sign-in and cannot be
              changed directly here.
            </p>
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
                  fieldErrors.phone
                    ? "profile-phone-error"
                    : "profile-phone-hint"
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
            ) : (
              <p
                id="profile-phone-hint"
                className="text-xs text-muted-foreground"
              >
                Include 10 to 15 digits. Leave blank and save to remove your
                saved phone number.
              </p>
            )}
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

      {/* Right Column: Default Address Summary & Account Metadata */}
      <div className="space-y-6 lg:col-span-5">
        <section
          aria-labelledby="default-address-summary-heading"
          className="space-y-4 rounded-2xl border border-border bg-card p-6 sm:p-7"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/75 pb-4">
            <div className="flex items-center gap-2.5">
              <MapPin aria-hidden="true" className="size-5 text-accent" />
              <h2
                id="default-address-summary-heading"
                className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
              >
                Default Address
              </h2>
            </div>
            {defaultAddress ? (
              <Badge variant="success">Default</Badge>
            ) : null}
          </div>

          {defaultAddress ? (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">
                  {getAddressLabelDisplay(defaultAddress.label)}
                </Badge>
                <Badge variant="outline">{defaultAddress.country}</Badge>
              </div>
              <p className="pt-1 font-semibold text-foreground">
                {defaultAddress.fullName}
              </p>
              <p className="leading-relaxed text-muted-foreground">
                {defaultAddress.addressLine1}
                {defaultAddress.addressLine2
                  ? `, ${defaultAddress.addressLine2}`
                  : ""}
              </p>
              {defaultAddress.landmark ? (
                <p className="text-xs text-muted-foreground">
                  Landmark: {defaultAddress.landmark}
                </p>
              ) : null}
              <p className="text-foreground">
                {formatAddressRegionLine(defaultAddress)}
              </p>
              <p className="text-xs text-muted-foreground">
                Phone: {defaultAddress.phone}
              </p>
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">
              You have not saved a shipping address yet. Save an address with
              PIN or ZIP auto-fill for faster future checkout.
            </p>
          )}

          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={onManageAddresses}
              className="min-h-11 w-full gap-2"
            >
              <span>
                {defaultAddress ? "Manage Address Book" : "Add Shipping Address"}
              </span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </section>

        {/* Account Timeline Metadata */}
        {memberSince || lastLogin ? (
          <section className="rounded-2xl border border-border bg-surface-subtle/50 p-5">
            <dl className="space-y-3 text-xs">
              {memberSince ? (
                <div className="flex items-center justify-between gap-4">
                  <dt className="font-medium text-muted-foreground">
                    Member Since
                  </dt>
                  <dd className="font-medium text-foreground">{memberSince}</dd>
                </div>
              ) : null}
              {lastLogin ? (
                <div className="flex items-center justify-between gap-4">
                  <dt className="font-medium text-muted-foreground">
                    Last Sign-In
                  </dt>
                  <dd className="font-medium text-foreground">{lastLogin}</dd>
                </div>
              ) : null}
            </dl>
          </section>
        ) : null}
      </div>
    </div>
  );
}
