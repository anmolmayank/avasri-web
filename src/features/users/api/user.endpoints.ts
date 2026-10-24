/** Account lookup and property-scoped membership management APIs. */
import { baseApi } from "@/app/api/baseApi";
import type {
  AddPropertyMembershipRequest,
  CreateUserRequest,
  CreateUserResponse,
  CreatePropertyRequest,
  CreatePropertyResponse,
  GetUsersResponse,
  PropertyMembershipListResponse,
  PropertyMembershipResponse,
  UpdatePropertyMembershipRequest,
} from "../models";

export const userApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createUser: builder.mutation<CreateUserResponse, CreateUserRequest>({
      query: (body) => ({ url: "/users", method: "POST", body }),
    }),

    /** Exact email search allows an Owner to find a registered account with no property membership yet. */
    getUsers: builder.query<GetUsersResponse, { email: string } | void>({
      query: (args) => ({
        url: "/users",
        method: "GET",
        ...(args?.email ? { params: { email: args.email.trim().toLowerCase() } } : {}),
      }),
      providesTags: ["User"],
    }),

    createProperty: builder.mutation<CreatePropertyResponse, CreatePropertyRequest>({
      query: (body) => ({ url: "/properties", method: "POST", body }),
      invalidatesTags: ["Auth", "PropertyMembership"],
    }),

    getPropertyMemberships: builder.query<PropertyMembershipListResponse, string>({
      query: (propertyId) => ({ url: `/properties/${propertyId}/memberships`, method: "GET" }),
      providesTags: (_result, _error, propertyId) => [{ type: "PropertyMembership", id: propertyId }],
    }),

    addPropertyMembership: builder.mutation<
      PropertyMembershipResponse,
      { propertyId: string; body: AddPropertyMembershipRequest }
    >({
      query: ({ propertyId, body }) => ({ url: `/properties/${propertyId}/memberships`, method: "POST", body }),
      invalidatesTags: (_result, _error, { propertyId }) => [
        { type: "PropertyMembership", id: propertyId },
        "User",
        "Auth",
      ],
    }),

    updatePropertyMembership: builder.mutation<
      PropertyMembershipResponse,
      { propertyId: string; membershipId: string; body: UpdatePropertyMembershipRequest }
    >({
      query: ({ propertyId, membershipId, body }) => ({
        url: `/properties/${propertyId}/memberships/${membershipId}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { propertyId }) => [
        { type: "PropertyMembership", id: propertyId },
        "Auth",
      ],
    }),

    revokePropertyMembership: builder.mutation<
      PropertyMembershipResponse,
      { propertyId: string; membershipId: string }
    >({
      query: ({ propertyId, membershipId }) => ({
        url: `/properties/${propertyId}/memberships/${membershipId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { propertyId }) => [
        { type: "PropertyMembership", id: propertyId },
        "Auth",
      ],
    }),
  }),
});

export const {
  useCreateUserMutation,
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetPropertyMembershipsQuery,
  useCreatePropertyMutation,
  useAddPropertyMembershipMutation,
  useUpdatePropertyMembershipMutation,
  useRevokePropertyMembershipMutation,
} = userApi;
