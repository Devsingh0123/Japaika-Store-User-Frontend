import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api/axios";
import type { MarketCountry } from "@/lib/market";
import type {
  AddressDetailData,
  AddressListData,
  CreateAddressPayload,
  CustomerAddress,
  CustomerProfileData,
  DeleteAddressData,
  PostalLookupData,
  UpdateAddressPayload,
  UpdateProfileData,
  UpdateProfilePayload,
} from "@/types/profile";

export const profileApi = {
  getProfile(signal?: AbortSignal): Promise<CustomerProfileData> {
    return apiGet<CustomerProfileData>("/profile", { signal });
  },

  updateProfile(payload: UpdateProfilePayload): Promise<UpdateProfileData> {
    return apiPatch<UpdateProfileData, UpdateProfilePayload>(
      "/profile",
      payload
    );
  },

  async listAddresses(
    country?: MarketCountry,
    signal?: AbortSignal
  ): Promise<CustomerAddress[]> {
    const data = await apiGet<AddressListData>("/addresses", {
      params: country ? { country } : undefined,
      signal,
    });
    return data.items;
  },

  async getAddressById(
    id: string,
    signal?: AbortSignal
  ): Promise<CustomerAddress> {
    const data = await apiGet<AddressDetailData>(
      `/addresses/${encodeURIComponent(id)}`,
      { signal }
    );
    return data.address;
  },

  async createAddress(payload: CreateAddressPayload): Promise<CustomerAddress> {
    const data = await apiPost<AddressDetailData, CreateAddressPayload>(
      "/addresses",
      payload
    );
    return data.address;
  },

  async updateAddress(
    id: string,
    payload: UpdateAddressPayload
  ): Promise<CustomerAddress> {
    const data = await apiPatch<AddressDetailData, UpdateAddressPayload>(
      `/addresses/${encodeURIComponent(id)}`,
      payload
    );
    return data.address;
  },

  async setDefaultAddress(id: string): Promise<CustomerAddress> {
    const data = await apiPatch<AddressDetailData>(
      `/addresses/${encodeURIComponent(id)}/default`
    );
    return data.address;
  },

  deleteAddress(id: string): Promise<DeleteAddressData> {
    return apiDelete<DeleteAddressData>(`/addresses/${encodeURIComponent(id)}`);
  },

  lookupPostalCode(
    country: MarketCountry,
    postalCode: string,
    signal?: AbortSignal
  ): Promise<PostalLookupData> {
    return apiGet<PostalLookupData>("/addresses/lookup", {
      params: { country, postalCode },
      skipAuthRefresh: true,
      signal,
    });
  },
};
