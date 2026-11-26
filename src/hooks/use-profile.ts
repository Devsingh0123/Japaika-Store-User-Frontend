"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { profileApi } from "@/lib/api/profile.api";
import type { MarketCountry } from "@/lib/market";
import { validatePostalCode } from "@/lib/profile-helpers";
import { queryKeys } from "@/lib/query/query-keys";
import { useAuthSession } from "@/hooks/use-auth";
import type {
  CreateAddressPayload,
  UpdateAddressPayload,
  UpdateProfilePayload,
} from "@/types/profile";

export function useProfileQuery(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.profile.detail(),
    queryFn: ({ signal }) => profileApi.getProfile(signal),
    enabled,
    staleTime: 60_000,
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const { setAuthenticatedUser } = useAuthSession();

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) =>
      profileApi.updateProfile(payload),
    onSuccess: (data) => {
      setAuthenticatedUser(data.user);
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
    },
  });
}

export function useAddressesQuery(options?: {
  country?: MarketCountry;
  enabled?: boolean;
}) {
  const country = options?.country;
  return useQuery({
    queryKey: queryKeys.addresses.list(country),
    queryFn: ({ signal }) => profileApi.listAddresses(country, signal),
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
  });
}

export function useCreateAddressMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAddressPayload) =>
      profileApi.createAddress(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
    },
  });
}

export function useUpdateAddressMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateAddressPayload;
    }) => profileApi.updateAddress(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
    },
  });
}

export function useSetDefaultAddressMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => profileApi.setDefaultAddress(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
    },
  });
}

export function useDeleteAddressMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => profileApi.deleteAddress(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.addresses.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
    },
  });
}

/**
 * Self-hosted PIN/ZIP lookup via `GET /api/v1/addresses/lookup`.
 * Automatically gates requests so partial/invalid postal inputs never hit the backend,
 * and caches valid lookups for 10 minutes.
 */
export function usePostalLookupQuery(
  country: MarketCountry,
  postalCode: string,
  enabled: boolean
) {
  const validation = validatePostalCode(country, postalCode);
  const lookupCode = validation.normalizedLookupCode;

  return useQuery({
    queryKey: queryKeys.addresses.lookup(country, lookupCode),
    queryFn: ({ signal }) =>
      profileApi.lookupPostalCode(country, lookupCode, signal),
    enabled: enabled && validation.isValid && Boolean(lookupCode),
    staleTime: 10 * 60_000,
    retry: false,
  });
}
