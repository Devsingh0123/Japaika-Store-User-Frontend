"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { couponsApi } from "@/lib/api/coupons.api";
import {
  MAX_VALIDATE_CART_ITEMS,
  buildCartValidationSignature,
  normalizeCouponCode,
  parseCouponError,
  validateCouponCodeInput,
} from "@/lib/coupon-helpers";
import { getCurrencyForCountry, type MarketCountry } from "@/lib/market";
import { queryKeys } from "@/lib/query/query-keys";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearAppliedCoupon,
  dismissCouponNotice,
  setAppliedCoupon,
} from "@/store/slices/cart.slice";
import type { ResolvedCartItem } from "@/types/cart";
import type {
  AppliedCouponSummary,
  ValidateCouponCartItemInput,
  ValidateCouponResponse,
  ValidatedCartSummary,
} from "@/types/coupon";

/**
 * Fetches active, non-expired, non-exhausted `public` coupons for the active market (`IN` / `US`).
 */
export function usePublicCoupons(
  country: MarketCountry,
  options?: { enabled?: boolean }
) {
  const enabled = options?.enabled ?? true;

  return useQuery({
    queryKey: queryKeys.coupons.publicList(country),
    queryFn: ({ signal }) => couponsApi.getPublicCoupons(country, signal),
    enabled,
    staleTime: 60_000,
  });
}

/**
 * Manages single-coupon application, live backend re-validation on item changes,
 * and structured error/auto-invalidation handling for a regional market cart or ephemeral Buy Now checkout.
 */
export function useCartCoupon(
  country: MarketCountry,
  resolvedItems: readonly ResolvedCartItem[],
  options?: { enabled?: boolean; ephemeral?: boolean }
) {
  const enabled = options?.enabled ?? true;
  const isEphemeral = Boolean(options?.ephemeral);
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const currency = getCurrencyForCountry(country);

  const reduxAppliedCouponCode = useAppSelector(
    (state) => state.cart.appliedCoupons[country]
  );
  const reduxCouponNotice = useAppSelector(
    (state) => state.cart.couponNotice[country]
  );

  const [localCode, setLocalCode] = useState<string | null>(null);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  const queryCouponCode = isEphemeral ? localCode : reduxAppliedCouponCode;

  const [applyError, setApplyError] = useState<string | null>(null);
  const [applyingCode, setApplyingCode] = useState<string | null>(null);

  const purchasableItems = useMemo<ValidateCouponCartItemInput[]>(
    () =>
      resolvedItems
        .filter((item) => item.status === "available" && item.quantity > 0)
        .slice(0, MAX_VALIDATE_CART_ITEMS)
        .map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
    [resolvedItems]
  );

  const itemsSignature = useMemo(
    () => buildCartValidationSignature(purchasableItems),
    [purchasableItems]
  );

  const shouldValidateApplied = Boolean(
    enabled && queryCouponCode && purchasableItems.length > 0
  );

  const validationQuery = useQuery({
    queryKey: queryKeys.coupons.validate(
      country,
      queryCouponCode ?? "",
      itemsSignature
    ),
    queryFn: ({ signal }) =>
      couponsApi.validateCartAndCoupon(
        {
          country,
          couponCode: queryCouponCode,
          items: purchasableItems,
        },
        signal
      ),
    enabled: shouldValidateApplied,
    staleTime: 15_000,
    retry: (failureCount, error) => {
      const parsed = parseCouponError(error, currency);
      return !parsed.isDeterministicInvalidation && failureCount < 1;
    },
  });

  const parsedValidationError = useMemo(() => {
    if (!queryCouponCode || !validationQuery.isError) {
      return null;
    }
    return parseCouponError(validationQuery.error, currency);
  }, [currency, queryCouponCode, validationQuery.error, validationQuery.isError]);

  const isEphemeralInvalidated = Boolean(
    isEphemeral && localCode && parsedValidationError?.isDeterministicInvalidation
  );

  const appliedCouponCode = isEphemeral
    ? isEphemeralInvalidated
      ? null
      : localCode
    : reduxAppliedCouponCode;

  const couponNotice = isEphemeral
    ? isEphemeralInvalidated && !noticeDismissed
      ? `${localCode} was removed: ${parsedValidationError?.message}`
      : null
    : reduxCouponNotice;

  // Automatically clear stale applied coupons if live cart changes invalidate them
  useEffect(() => {
    if (isEphemeral || !reduxAppliedCouponCode || !validationQuery.isError) {
      return;
    }

    const parsed = parseCouponError(validationQuery.error, currency);
    if (!parsed.isDeterministicInvalidation) {
      return;
    }

    dispatch(
      clearAppliedCoupon({
        country,
        notice: `${reduxAppliedCouponCode} was removed: ${parsed.message}`,
        announcement: `Coupon ${reduxAppliedCouponCode} was removed. ${parsed.message}`,
      })
    );
  }, [
    country,
    currency,
    dispatch,
    isEphemeral,
    reduxAppliedCouponCode,
    validationQuery.error,
    validationQuery.isError,
  ]);

  const applyMutation = useMutation<ValidateCouponResponse, unknown, string>({
    mutationFn: async (normalizedCode) =>
      couponsApi.validateCartAndCoupon({
        country,
        couponCode: normalizedCode,
        items: purchasableItems,
      }),
  });

  const applyCoupon = useCallback(
    async (rawCode: string): Promise<boolean> => {
      const normalized = normalizeCouponCode(rawCode);
      const clientValidationError = validateCouponCodeInput(normalized);
      if (clientValidationError) {
        setApplyError(clientValidationError);
        return false;
      }

      if (purchasableItems.length === 0) {
        setApplyError(
          isEphemeral
            ? "No available item to apply a coupon."
            : "Add at least one available item to your cart before applying a coupon."
        );
        return false;
      }

      setApplyError(null);
      setApplyingCode(normalized);

      try {
        const data = await applyMutation.mutateAsync(normalized);
        if (!data.coupon) {
          setApplyError("Unable to apply this coupon right now.");
          return false;
        }

        queryClient.setQueryData(
          queryKeys.coupons.validate(country, data.coupon.code, itemsSignature),
          data
        );

        if (isEphemeral) {
          setLocalCode(data.coupon.code);
          setNoticeDismissed(false);
        } else {
          dispatch(
            setAppliedCoupon({
              country,
              code: data.coupon.code,
              announcement: `Applied coupon ${data.coupon.code}.`,
            })
          );
        }
        return true;
      } catch (error) {
        const parsed = parseCouponError(error, currency);
        setApplyError(parsed.message);
        return false;
      } finally {
        setApplyingCode(null);
      }
    },
    [
      applyMutation,
      country,
      currency,
      dispatch,
      isEphemeral,
      itemsSignature,
      purchasableItems,
      queryClient,
    ]
  );

  const removeCoupon = useCallback(() => {
    setApplyError(null);
    if (isEphemeral) {
      setLocalCode(null);
      setNoticeDismissed(false);
      return;
    }
    dispatch(clearAppliedCoupon({ country }));
  }, [country, dispatch, isEphemeral]);

  const clearApplyError = useCallback(() => {
    setApplyError(null);
  }, []);

  const dismissNotice = useCallback(() => {
    if (isEphemeral) {
      setNoticeDismissed(true);
      setLocalCode(null);
      return;
    }
    dispatch(dismissCouponNotice(country));
  }, [country, dispatch, isEphemeral]);

  const retryValidation = useCallback(() => {
    void validationQuery.refetch();
  }, [validationQuery]);

  const hasValidActiveResponse = Boolean(
    appliedCouponCode &&
      purchasableItems.length > 0 &&
      validationQuery.data?.coupon &&
      validationQuery.data.coupon.code === appliedCouponCode
  );

  const appliedCoupon: AppliedCouponSummary | null = hasValidActiveResponse
    ? (validationQuery.data?.coupon ?? null)
    : null;

  const validatedSummary: ValidatedCartSummary | null = hasValidActiveResponse
    ? (validationQuery.data?.summary ?? null)
    : null;

  const discountAmount = validatedSummary
    ? Math.max(0, Number(validatedSummary.discountAmount) || 0)
    : 0;

  const payableSubtotal = validatedSummary
    ? Math.max(0, Number(validatedSummary.payableSubtotal) || 0)
    : null;

  const validatedSubtotal = validatedSummary
    ? Math.max(0, Number(validatedSummary.subtotal) || 0)
    : null;

  const networkValidationError = useMemo(() => {
    if (!appliedCouponCode || !parsedValidationError) {
      return null;
    }
    return parsedValidationError.isNetworkError
      ? parsedValidationError.message
      : null;
  }, [appliedCouponCode, parsedValidationError]);

  return {
    appliedCouponCode,
    appliedCoupon,
    validatedSummary,
    validatedSubtotal,
    discountAmount,
    payableSubtotal,
    hasPurchasableItems: purchasableItems.length > 0,
    isApplying: applyMutation.isPending,
    applyingCode,
    isRevalidating:
      shouldValidateApplied &&
      (validationQuery.isPending || validationQuery.isFetching),
    applyError,
    networkValidationError,
    couponNotice,
    applyCoupon,
    removeCoupon,
    clearApplyError,
    dismissNotice,
    retryValidation,
  };
}
