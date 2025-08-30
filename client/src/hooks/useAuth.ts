import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { User } from '../../../shared/schema';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
}

export function useAuth(): AuthState {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const queryClient = useQueryClient();

  // Check if user is authenticated
  const { data: authData, isLoading } = useQuery({
    queryKey: ['/api/auth/me'],
    queryFn: async () => {
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });
      
      if (!response.ok) {
        throw new Error('Not authenticated');
      }
      
      return response.json();
    },
    enabled: !!authToken,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Initialize auth token from localStorage on mount
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      setAuthToken(token);
    }
  }, []);

  const login = (user: User, token: string) => {
    localStorage.setItem('authToken', token);
    setAuthToken(token);
    
    // Set the user data in cache
    queryClient.setQueryData(['/api/auth/me'], { user });
  };

  const logout = async () => {
    try {
      // Call logout endpoint to invalidate session
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });
    } catch (error) {
      console.error('Logout error:', error);
    }

    // Clear local state
    localStorage.removeItem('authToken');
    setAuthToken(null);
    
    // Clear all cached data
    queryClient.clear();
  };

  return {
    user: authData?.user || null,
    isAuthenticated: !!authData?.user,
    isLoading: isLoading && !!authToken,
    login,
    logout,
  };
}