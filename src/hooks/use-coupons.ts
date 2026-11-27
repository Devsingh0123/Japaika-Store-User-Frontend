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
 * Manages single-coupon application, live backend re-validation on cart changes,
 * and structured error/auto-invalidation handling for a regional market cart.
 */
export function useCartCoupon(
  country: MarketCountry,
  resolvedItems: readonly ResolvedCartItem[],
  options?: { enabled?: boolean }
) {
  const enabled = options?.enabled ?? true;
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const currency = getCurrencyForCountry(country);

  const appliedCouponCode = useAppSelector(
    (state) => state.cart.appliedCoupons[country]
  );
  const couponNotice = useAppSelector(
    (state) => state.cart.couponNotice[country]
  );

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
    enabled && appliedCouponCode && purchasableItems.length > 0
  );

  const validationQuery = useQuery({
    queryKey: queryKeys.coupons.validate(
      country,
      appliedCouponCode ?? "",
      itemsSignature
    ),
    queryFn: ({ signal }) =>
      couponsApi.validateCartAndCoupon(
        {
          country,
          couponCode: appliedCouponCode,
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

  // Automatically clear stale applied coupons if live cart changes invalidate them
  useEffect(() => {
    if (!appliedCouponCode || !validationQuery.isError) {
      return;
    }

    const parsed = parseCouponError(validationQuery.error, currency);
    if (!parsed.isDeterministicInvalidation) {
      return;
    }

    dispatch(
      clearAppliedCoupon({
        country,
        notice: `${appliedCouponCode} was removed: ${parsed.message}`,
        announcement: `Coupon ${appliedCouponCode} was removed. ${parsed.message}`,
      })
    );
  }, [
    appliedCouponCode,
    country,
    currency,
    dispatch,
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
          "Add at least one available item to your cart before applying a coupon."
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

        dispatch(
          setAppliedCoupon({
            country,
            code: data.coupon.code,
            announcement: `Applied coupon ${data.coupon.code}.`,
          })
        );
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
      itemsSignature,
      purchasableItems,
      queryClient,
    ]
  );

  const removeCoupon = useCallback(() => {
    setApplyError(null);
    dispatch(clearAppliedCoupon({ country }));
  }, [country, dispatch]);

  const clearApplyError = useCallback(() => {
    setApplyError(null);
  }, []);

  const dismissNotice = useCallback(() => {
    dispatch(dismissCouponNotice(country));
  }, [country, dispatch]);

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
    if (!appliedCouponCode || !validationQuery.isError) {
      return null;
    }
    const parsed = parseCouponError(validationQuery.error, currency);
    return parsed.isNetworkError ? parsed.message : null;
  }, [appliedCouponCode, currency, validationQuery.error, validationQuery.isError]);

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
