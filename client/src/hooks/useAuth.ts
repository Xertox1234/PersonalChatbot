import { useQuery } from "@tanstack/react-query";

export function useAuth() {
  const { data: user, isLoading } = useQuery({
    queryKey: ["/api/auth/user"],
    retry: false,
  });

  return {
    user: user && typeof user === 'object' && Object.keys(user).length > 0 ? user : null,
    isLoading,
    isAuthenticated: !!user && typeof user === 'object' && Object.keys(user).length > 0,
  };
}
