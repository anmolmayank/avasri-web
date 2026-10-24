/** Authentication endpoints; the backend identity and memberships are authoritative. */
import { baseApi } from "@/app/api/baseApi";
import { clearAuthSession, saveAuthSession, saveAuthenticatedUser } from "../utils/authSession";
import type { LoginRequest, LoginResponse, CurrentUserResponse } from "../models";

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<LoginResponse, LoginRequest>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      async onQueryStarted(_, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          saveAuthSession(data.data.accessToken, data.data.user);
        } catch {
          // LoginForm renders the API error message.
        }
      },
      invalidatesTags: ["Auth"],
    }),

    getCurrentUser: builder.query<CurrentUserResponse, void>({
      query: () => ({ url: "/auth/me", method: "GET" }),
      providesTags: ["Auth"],
      async onQueryStarted(_, { queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          saveAuthenticatedUser(data.data);
        } catch (error_: unknown) {
          const rejection = error_ as { error?: { status?: number | string } };
          if (rejection.error?.status === 401) clearAuthSession();
        }
      },
    }),
  }),
});

export const { useLoginMutation, useGetCurrentUserQuery } = authApi;
