"use client";

import { useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  Home,
  MapPin,
  Pencil,
  Phone,
  Star,
  Trash2,
} from "lucide-react";
import {
  formatAddressRegionLine,
  getAddressLabelDisplay,
} from "@/lib/profile-helpers";
import { cn } from "@/lib/utils";
import type { AddressLabel, CustomerAddress } from "@/types/profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface AddressCardProps {
  address: CustomerAddress;
  isSettingDefault: boolean;
  isDeleting: boolean;
  onEdit: (address: CustomerAddress) => void;
  onSetDefault: (id: string) => void;
  onDelete: (id: string) => void;
}

function LabelIcon({ label }: { label: AddressLabel }) {
  switch (label) {
    case "home":
      return <Home aria-hidden="true" className="size-3.5 text-accent" />;
    case "work":
      return <Briefcase aria-hidden="true" className="size-3.5 text-accent" />;
    case "other":
      return <MapPin aria-hidden="true" className="size-3.5 text-accent" />;
  }
}

export function AddressCard({
  address,
  isSettingDefault,
  isDeleting,
  onEdit,
  onSetDefault,
  onDelete,
}: AddressCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <article
      className={cn(
        "flex flex-col justify-between rounded-2xl border bg-card p-5 transition-colors",
        address.isDefault
          ? "border-accent/45 ring-1 ring-accent/15"
          : "border-border hover:border-foreground/20"
      )}
    >
      <div className="space-y-3">
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-foreground">
              <LabelIcon label={address.label} />
              <span>{getAddressLabelDisplay(address.label)}</span>
            </span>

            <Badge variant="outline" className="text-[11px]">
              {address.country === "IN" ? "India · IN" : "USA · US"}
            </Badge>
          </div>

          {address.isDefault ? (
            <Badge variant="success" className="gap-1">
              <CheckCircle2 aria-hidden="true" className="size-3" />
              <span>Default Shipping</span>
            </Badge>
          ) : null}
        </div>

        {/* Recipient & Address Body */}
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-foreground">{address.fullName}</p>
          <p className="leading-relaxed text-muted-foreground">
            {address.addressLine1}
            {address.addressLine2 ? `, ${address.addressLine2}` : ""}
          </p>
          {address.landmark ? (
            <p className="text-xs text-muted-foreground">
              Landmark: {address.landmark}
            </p>
          ) : null}
          <p className="font-medium text-foreground">
            {formatAddressRegionLine(address)}
          </p>
          <p className="inline-flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
            <Phone aria-hidden="true" className="size-3.5" />
            <span>{address.phone}</span>
          </p>
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-5 border-t border-border/75 pt-4">
        {!confirmDelete ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDeleting || isSettingDefault}
              onClick={() => onEdit(address)}
              className="min-h-11 gap-1.5 px-3.5"
            >
              <Pencil aria-hidden="true" className="size-3.5" />
              <span>Edit</span>
            </Button>

            {!address.isDefault ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isSettingDefault}
                disabled={isDeleting}
                onClick={() => onSetDefault(address.id)}
                className="min-h-11 gap-1.5 px-3.5"
              >
                <Star aria-hidden="true" className="size-3.5 text-accent" />
                <span>Set as Default</span>
              </Button>
            ) : null}

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isDeleting || isSettingDefault}
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete ${getAddressLabelDisplay(address.label)} address for ${address.fullName}`}
              className="ml-auto min-h-11 gap-1.5 px-3 text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
            >
              <Trash2 aria-hidden="true" className="size-3.5" />
              <span>Delete</span>
            </Button>
          </div>
        ) : (
          <div
            role="region"
            aria-label="Confirm delete address"
            className="space-y-2.5 rounded-xl border border-destructive/30 bg-destructive-soft/60 p-3.5"
          >
            <p className="text-xs font-medium leading-relaxed text-foreground">
              {address.isDefault
                ? "Delete this default address? Another saved address (if any) will automatically become your default."
                : "Remove this address from your address book?"}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                isLoading={isDeleting}
                onClick={() => onDelete(address.id)}
                className="min-h-10 flex-1"
              >
                Confirm Delete
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(false)}
                className="min-h-10"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
