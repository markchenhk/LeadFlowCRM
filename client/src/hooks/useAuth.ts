import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from '../../../shared/schema';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export function useAuth(): AuthState {
  const queryClient = useQueryClient();

  // Check if user is authenticated using session cookies
  const { data: authData, isLoading, error } = useQuery({
    queryKey: ['/api/auth/me'],
    queryFn: async () => {
      const response = await fetch('/api/auth/me', {
        credentials: 'include', // Include cookies for session auth
      });
      
      if (!response.ok) {
        return null; // Return null instead of throwing to handle unauthenticated state
      }
      
      return response.json();
    },
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const login = async (username: string, password: string) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
      credentials: 'include', // Include cookies
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Login failed');
    }

    // Refresh auth data after successful login
    queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
  };

  const logout = async () => {
    try {
      // Call logout endpoint to invalidate session
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include', // Include cookies
      });
    } catch (error) {
      console.error('Logout error:', error);
    }

    // Clear all cached data
    queryClient.clear();
    
    // Set auth data to null immediately for instant UI update
    queryClient.setQueryData(['/api/auth/me'], null);
    
    // Also invalidate to ensure fresh data on next auth check
    queryClient.invalidateQueries({ queryKey: ['/api/auth/me'] });
  };

  return {
    user: authData?.user || null,
    isAuthenticated: !!authData?.user,
    isLoading: isLoading,
    login,
    logout,
  };
}