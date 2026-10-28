import { create } from "zustand";
import { createJSONStorage, devtools, persist } from "zustand/middleware";
import type { AuthActions, AuthState } from "./types";

export const useAuthStore = create<AuthState & AuthActions>()(
  devtools(
    persist(
      (set) => ({
        access_token: null,
        refresh_token: null,
        userId: null,
        role: null,
        roles: [],
        isVerify: false,
        user: null,

        setAuth: ({
          access_token,
          refresh_token,
          userId,
          role,
          roles,
          isVerify,
          user,
        }) =>
          set((state) => ({
            access_token,
            refresh_token:
              refresh_token !== undefined ? refresh_token : state.refresh_token,
            userId: userId !== undefined ? userId : state.userId,
            role: role !== undefined ? role : state.role,
            roles:
              roles ??
              (role
                ? [role]
                : state.roles.length > 0
                  ? state.roles
                  : []),
            isVerify: isVerify ?? true,
            user: user !== undefined ? user : state.user,
          })),

        setUser: (user) =>
          set((state) => {
            const roleName =
              user?.role && typeof user.role === "object"
                ? user.role.name
                : typeof user?.role === "string"
                  ? user.role
                  : state.role;

            return {
              user,
              ...(user ? { userId: user.id } : {}),
              ...(roleName ? { role: roleName } : {}),
            };
          }),

        setIsVerify: (isVerify) => set({ isVerify }),

        clearAuth: () =>
          set({
            access_token: null,
            refresh_token: null,
            userId: null,
            role: null,
            roles: [],
            isVerify: false,
            user: null,
          }),
      }),
      {
        name: "icams-auth-storage", // key trong localStorage
        storage: createJSONStorage(() => localStorage), // su dung localStorage
      },
    ),
  ),
);
