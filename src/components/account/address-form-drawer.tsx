"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  Info,
  Loader2,
  MapPin,
  X,
} from "lucide-react";
import { MARKET_LIST, type MarketCountry } from "@/lib/market";
import {
  ADDRESS_LABELS,
  getAddressLabelDisplay,
  parseFormApiError,
  validateAddressForm,
  validatePostalCode,
  type AddressFormValues,
} from "@/lib/profile-helpers";
import { cn } from "@/lib/utils";
import {
  useCreateAddressMutation,
  usePostalLookupQuery,
  useUpdateAddressMutation,
} from "@/hooks/use-profile";
import type { AddressLabel, CustomerAddress } from "@/types/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBanner } from "@/components/ui/status-banner";

export interface AddressFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  editingAddress: CustomerAddress | null;
  defaultCountry: MarketCountry;
  lockedCountry?: MarketCountry;
  defaultFullName?: string | null;
  defaultPhone?: string | null;
  isFirstAddress: boolean;
  onSaved: (message: string, savedAddress?: CustomerAddress) => void;
}

interface AddressFormDrawerBodyProps {
  editingAddress: CustomerAddress | null;
  defaultCountry: MarketCountry;
  lockedCountry?: MarketCountry;
  defaultFullName?: string | null;
  defaultPhone?: string | null;
  isFirstAddress: boolean;
  onClose: () => void;
  onSaved: (message: string, savedAddress?: CustomerAddress) => void;
}

function buildInitialValues(params: {
  editingAddress: CustomerAddress | null;
  defaultCountry: MarketCountry;
  defaultFullName?: string | null;
  defaultPhone?: string | null;
  isFirstAddress: boolean;
}): AddressFormValues {
  const { editingAddress, defaultCountry, defaultFullName, defaultPhone, isFirstAddress } =
    params;

  if (editingAddress) {
    return {
      label: editingAddress.label,
      fullName: editingAddress.fullName,
      phone: editingAddress.phone,
      addressLine1: editingAddress.addressLine1,
      addressLine2: editingAddress.addressLine2 ?? "",
      landmark: editingAddress.landmark ?? "",
      city: editingAddress.city,
      district: editingAddress.district ?? "",
      state: editingAddress.state,
      postalCode: editingAddress.postalCode,
      country: editingAddress.country,
      isDefault: editingAddress.isDefault,
    };
  }

  return {
    label: "home",
    fullName: defaultFullName?.trim() ?? "",
    phone: defaultPhone?.trim() ?? "",
    addressLine1: "",
    addressLine2: "",
    landmark: "",
    city: "",
    district: "",
    state: "",
    postalCode: "",
    country: defaultCountry,
    isDefault: isFirstAddress,
  };
}

function AddressFormDrawerBody({
  editingAddress,
  defaultCountry,
  lockedCountry,
  defaultFullName,
  defaultPhone,
  isFirstAddress,
  onClose,
  onSaved,
}: AddressFormDrawerBodyProps) {
  const isEditing = Boolean(editingAddress);
  const effectiveDefaultCountry = lockedCountry ?? defaultCountry;
  const [values, setValues] = useState<AddressFormValues>(() =>
    buildInitialValues({
      editingAddress,
      defaultCountry: effectiveDefaultCountry,
      defaultFullName,
      defaultPhone,
      isFirstAddress,
    })
  );
  // In Edit mode, do not overwrite saved city/district/state until user edits postalCode or country
  const [lookupEnabled, setLookupEnabled] = useState(!isEditing);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const lastAppliedLookupKeyRef = useRef<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const createMutation = useCreateAddressMutation();
  const updateMutation = useUpdateAddressMutation();
  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const postalValidation = validatePostalCode(values.country, values.postalCode);
  const postalLookup = usePostalLookupQuery(
    values.country,
    values.postalCode,
    lookupEnabled
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  // Apply auto-filled city, district, and state once per unique valid lookup result
  useEffect(() => {
    if (!lookupEnabled || !postalLookup.data?.found) {
      return;
    }

    const lookupKey = `${postalLookup.data.country}:${postalLookup.data.postalCode}`;
    if (lastAppliedLookupKeyRef.current === lookupKey) {
      return;
    }

    lastAppliedLookupKeyRef.current = lookupKey;
    const { city, district, state } = postalLookup.data;

    // Schedule state update asynchronously to keep effect transitions clean
    const frameId = window.requestAnimationFrame(() => {
      setValues((prev) => ({
        ...prev,
        city: city ?? prev.city,
        district: district ?? "",
        state: state ?? prev.state,
      }));
      setFieldErrors((prev) => {
        if (!prev.city && !prev.district && !prev.state) {
          return prev;
        }
        const next = { ...prev };
        delete next.city;
        delete next.district;
        delete next.state;
        return next;
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [lookupEnabled, postalLookup.data]);

  const updateField = <K extends keyof AddressFormValues>(
    field: K,
    nextValue: AddressFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleCountryChange = (nextCountry: MarketCountry) => {
    if (nextCountry === values.country) {
      return;
    }
    lastAppliedLookupKeyRef.current = null;
    setLookupEnabled(true);
    setValues((prev) => ({
      ...prev,
      country: nextCountry,
      postalCode: "",
      city: "",
      district: "",
      state: "",
    }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.postalCode;
      delete next.city;
      delete next.district;
      delete next.state;
      return next;
    });
  };

  const handlePostalCodeChange = (nextPostal: string) => {
    lastAppliedLookupKeyRef.current = null;
    setLookupEnabled(true);
    updateField("postalCode", nextPostal);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const clientErrors = validateAddressForm(values);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    const payload = {
      label: values.label,
      fullName: values.fullName.trim(),
      phone: values.phone.trim(),
      addressLine1: values.addressLine1.trim(),
      addressLine2: values.addressLine2.trim() || null,
      landmark: values.landmark.trim() || null,
      city: values.city.trim(),
      district: values.district.trim() || null,
      state: values.state.trim(),
      postalCode: values.postalCode.trim(),
      country: values.country,
      isDefault: isFirstAddress ? true : values.isDefault,
    };

    try {
      if (editingAddress) {
        const updated = await updateMutation.mutateAsync({
          id: editingAddress.id,
          payload,
        });
        onSaved("Address updated successfully.", updated);
      } else {
        const created = await createMutation.mutateAsync(payload);
        onSaved("New address saved to your address book.", created);
      }
      onClose();
    } catch (error) {
      const parsed = parseFormApiError(error);
      setFieldErrors(parsed.fieldErrors);
      setFormError(parsed.formError);
    }
  };

  const isIndia = values.country === "IN";

  return (
    <motion.aside
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? "Edit shipping address" : "Add shipping address"}
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-y-0 right-0 flex w-[95vw] max-w-lg flex-col bg-background shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <MapPin aria-hidden="true" className="size-5 text-accent" />
          <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            {isEditing ? "Edit Address" : "Add New Address"}
          </h2>
        </div>

        <Button
          ref={closeButtonRef}
          type="button"
          variant="ghost"
          size="icon-touch"
          disabled={isSubmitting}
          onClick={onClose}
          aria-label="Close address form"
        >
          <X aria-hidden="true" className="size-5" />
        </Button>
      </div>

      {/* Scrollable Form Body */}
      <form
        id="address-book-form"
        noValidate
        onSubmit={handleSubmit}
        className="flex-1 space-y-5 overflow-y-auto px-5 py-5"
      >
        {formError ? (
          <StatusBanner variant="error">{formError}</StatusBanner>
        ) : null}

        {/* Country Selector */}
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold tracking-wide text-foreground uppercase">
            Country / Region
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {MARKET_LIST.map((market) => {
              const selected = values.country === market.country;
              const isLockedOut = Boolean(
                lockedCountry && market.country !== lockedCountry
              );
              return (
                <button
                  key={market.country}
                  type="button"
                  aria-pressed={selected}
                  disabled={isSubmitting || isLockedOut}
                  onClick={() => handleCountryChange(market.country)}
                  className={cn(
                    "flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50",
                    selected
                      ? "border-accent bg-accent-soft text-accent-soft-foreground"
                      : "border-border bg-card text-foreground hover:border-foreground/25 hover:bg-secondary/60"
                  )}
                >
                  <span>{market.label}</span>
                  <span className="text-xs text-muted-foreground">
                    ({market.country})
                  </span>
                </button>
              );
            })}
          </div>
          {lockedCountry ? (
            <p className="text-[11px] text-muted-foreground">
              Locked to your active checkout region ({lockedCountry}). Switch
              region in the header to ship elsewhere.
            </p>
          ) : null}
        </fieldset>

        {/* Address Label */}
        <fieldset className="space-y-2">
          <legend className="text-xs font-semibold tracking-wide text-foreground uppercase">
            Address Type
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {ADDRESS_LABELS.map((label: AddressLabel) => {
              const selected = values.label === label;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={selected}
                  disabled={isSubmitting}
                  onClick={() => updateField("label", label)}
                  className={cn(
                    "flex min-h-11 items-center justify-center rounded-lg border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    selected
                      ? "border-accent bg-accent-soft text-accent-soft-foreground"
                      : "border-border bg-card text-foreground hover:border-foreground/25"
                  )}
                >
                  {getAddressLabelDisplay(label)}
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Recipient Name & Phone */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="addr-full-name"
              className="block text-sm font-medium text-foreground"
            >
              Recipient Full Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="addr-full-name"
              name="fullName"
              autoComplete="name"
              maxLength={120}
              placeholder="Ananya Sharma"
              value={values.fullName}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.fullName) || undefined}
              onChange={(e) => updateField("fullName", e.target.value)}
              className="h-12"
            />
            {fieldErrors.fullName ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.fullName}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="addr-phone"
              className="block text-sm font-medium text-foreground"
            >
              Phone Number <span className="text-destructive">*</span>
            </label>
            <Input
              id="addr-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              placeholder={isIndia ? "+91 98765 43210" : "+1 415 555 0199"}
              value={values.phone}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.phone) || undefined}
              onChange={(e) => updateField("phone", e.target.value)}
              className="h-12"
            />
            {fieldErrors.phone ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.phone}
              </p>
            ) : null}
          </div>
        </div>

        {/* Postal Code with Live Self-Hosted Auto-Fill */}
        <div className="space-y-1.5 rounded-xl border border-border/80 bg-surface-subtle/50 p-4">
          <label
            htmlFor="addr-postal-code"
            className="block text-sm font-medium text-foreground"
          >
            {isIndia ? "PIN Code" : "ZIP Code"}{" "}
            <span className="text-destructive">*</span>
          </label>
          <div className="relative flex items-center">
            <Input
              id="addr-postal-code"
              name="postalCode"
              type="text"
              inputMode={isIndia ? "numeric" : "text"}
              autoComplete="postal-code"
              maxLength={isIndia ? 6 : 10}
              placeholder={isIndia ? "e.g., 560038" : "e.g., 10001 or 94107-1234"}
              value={values.postalCode}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.postalCode) || undefined}
              onChange={(e) => handlePostalCodeChange(e.target.value)}
              className="h-12 bg-card pr-10"
            />
            {postalLookup.isFetching ? (
              <Loader2
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 size-4 animate-spin text-accent"
              />
            ) : null}
          </div>

          {fieldErrors.postalCode ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {fieldErrors.postalCode}
            </p>
          ) : lookupEnabled && postalValidation.isValid ? (
            postalLookup.isFetching ? (
              <p
                aria-live="polite"
                className="text-xs text-muted-foreground"
              >
                Looking up city, district, and state...
              </p>
            ) : postalLookup.data?.found ? (
              <p
                aria-live="polite"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-success"
              >
                <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0" />
                <span>
                  Auto-filled from postal directory — you can edit below if
                  needed.
                </span>
              </p>
            ) : postalLookup.data && !postalLookup.data.found ? (
              <p
                aria-live="polite"
                className="inline-flex items-start gap-1.5 text-xs text-muted-foreground"
              >
                <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-accent" />
                <span>
                  Postal code not found in directory — please enter city,
                  district, and state manually below.
                </span>
              </p>
            ) : postalLookup.isError ? (
              <p
                aria-live="polite"
                className="inline-flex items-start gap-1.5 text-xs text-muted-foreground"
              >
                <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-warning" />
                <span>
                  Auto-fill is temporarily unavailable — please enter city,
                  district, and state manually.
                </span>
              </p>
            ) : null
          ) : (
            <p className="text-xs text-muted-foreground">
              {isIndia
                ? "Enter a 6-digit PIN code to auto-fill city, district, and state."
                : "Enter a 5-digit ZIP (or ZIP+4) to auto-fill city, county/district, and state."}
            </p>
          )}
        </div>

        {/* City, District & State (Always Editable) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="addr-city"
              className="block text-sm font-medium text-foreground"
            >
              City <span className="text-destructive">*</span>
            </label>
            <Input
              id="addr-city"
              name="city"
              autoComplete="address-level2"
              maxLength={100}
              placeholder={isIndia ? "Bengaluru" : "New York"}
              value={values.city}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.city) || undefined}
              onChange={(e) => updateField("city", e.target.value)}
              className="h-12"
            />
            {fieldErrors.city ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.city}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="addr-district"
              className="block text-sm font-medium text-foreground"
            >
              {isIndia ? "District" : "County / District"}{" "}
              <span className="font-normal text-muted-foreground">
                (Optional)
              </span>
            </label>
            <Input
              id="addr-district"
              name="district"
              maxLength={100}
              placeholder={isIndia ? "Bengaluru Urban" : "New York County"}
              value={values.district}
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.district) || undefined}
              onChange={(e) => updateField("district", e.target.value)}
              className="h-12"
            />
            {fieldErrors.district ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {fieldErrors.district}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="addr-state"
            className="block text-sm font-medium text-foreground"
          >
            State <span className="text-destructive">*</span>
          </label>
          <Input
            id="addr-state"
            name="state"
            autoComplete="address-level1"
            maxLength={100}
            placeholder={isIndia ? "Karnataka" : "California"}
            value={values.state}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.state) || undefined}
            onChange={(e) => updateField("state", e.target.value)}
            className="h-12"
          />
          {fieldErrors.state ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {fieldErrors.state}
            </p>
          ) : null}
        </div>

        {/* Street Address Lines & Landmark */}
        <div className="space-y-1.5">
          <label
            htmlFor="addr-line1"
            className="block text-sm font-medium text-foreground"
          >
            Address Line 1 <span className="text-destructive">*</span>
          </label>
          <Input
            id="addr-line1"
            name="addressLine1"
            autoComplete="address-line1"
            maxLength={200}
            placeholder="House / Flat No., Building, Street"
            value={values.addressLine1}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.addressLine1) || undefined}
            onChange={(e) => updateField("addressLine1", e.target.value)}
            className="h-12"
          />
          {fieldErrors.addressLine1 ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {fieldErrors.addressLine1}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="addr-line2"
              className="block text-sm font-medium text-foreground"
            >
              Address Line 2{" "}
              <span className="font-normal text-muted-foreground">
                (Optional)
              </span>
            </label>
            <Input
              id="addr-line2"
              name="addressLine2"
              autoComplete="address-line2"
              maxLength={200}
              placeholder="Area, Locality, Apt / Suite"
              value={values.addressLine2}
              disabled={isSubmitting}
              onChange={(e) => updateField("addressLine2", e.target.value)}
              className="h-12"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="addr-landmark"
              className="block text-sm font-medium text-foreground"
            >
              Landmark{" "}
              <span className="font-normal text-muted-foreground">
                (Optional)
              </span>
            </label>
            <Input
              id="addr-landmark"
              name="landmark"
              maxLength={160}
              placeholder="Near Metro Station / Temple"
              value={values.landmark}
              disabled={isSubmitting}
              onChange={(e) => updateField("landmark", e.target.value)}
              className="h-12"
            />
          </div>
        </div>

        {/* Default Shipping Toggle */}
        <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm">
          <input
            type="checkbox"
            checked={isFirstAddress ? true : values.isDefault}
            disabled={isSubmitting || isFirstAddress}
            onChange={(e) => updateField("isDefault", e.target.checked)}
            className="size-4 accent-accent"
          />
          <span className="font-medium text-foreground">
            {isFirstAddress
              ? "Set as default shipping address (automatic for first address)"
              : "Set as default shipping address"}
          </span>
        </label>
      </form>

      {/* Sticky Safe-Area Footer */}
      <div className="flex items-center gap-3 border-t border-border bg-card px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={isSubmitting}
          onClick={onClose}
          className="h-12 flex-1"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form="address-book-form"
          size="lg"
          isLoading={isSubmitting}
          className="h-12 flex-1 font-semibold"
        >
          {isEditing ? "Save Address" : "Add Address"}
        </Button>
      </div>
    </motion.aside>
  );
}

export function AddressFormDrawer({
  isOpen,
  onClose,
  editingAddress,
  defaultCountry,
  lockedCountry,
  defaultFullName,
  defaultPhone,
  isFirstAddress,
  onSaved,
}: AddressFormDrawerProps) {
  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-50">
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 bg-primary/40 backdrop-blur-[1px]"
          />

          <AddressFormDrawerBody
            key={editingAddress?.id ?? "new-address"}
            editingAddress={editingAddress}
            defaultCountry={defaultCountry}
            lockedCountry={lockedCountry}
            defaultFullName={defaultFullName}
            defaultPhone={defaultPhone}
            isFirstAddress={isFirstAddress}
            onClose={onClose}
            onSaved={onSaved}
          />
        </div>
      ) : null}
    </AnimatePresence>
  );
}
