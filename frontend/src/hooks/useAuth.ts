import { useState, useEffect, useCallback } from 'react';
import { useWeb3Store } from '@/services/web3';
import apiService from '@/services/api';
import { STORAGE_KEYS } from '@/utils/constants';
import { getStorageItem, setStorageItem, removeStorageItem } from '@/utils/helpers';
import toast from 'react-hot-toast';

interface User {
  id: string;
  walletAddress: string;
  username: string;
  avatar: string;
  identity: {
    verified: boolean;
    verificationLevel: number;
  };
  stats: {
    totalAssets: number;
    totalValue: number;
    tradesCompleted: number;
    reputation: number;
  };
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    token: null,
    isLoading: true,
    isAuthenticated: false,
  });

  const { isConnected, account, connect, disconnect } = useWeb3Store();

  // Initialize auth state from storage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const token = getStorageItem(STORAGE_KEYS.AUTH_TOKEN, null);
        const userData = getStorageItem(STORAGE_KEYS.USER_DATA, null);

        if (token && userData) {
          // Verify token is still valid
          const response = await apiService.verifyToken();
          if (response.success) {
            setAuthState({
              user: response.user,
              token,
              isLoading: false,
              isAuthenticated: true,
            });
          } else {
            // Token is invalid, clear storage
            clearAuth();
          }
        } else {
          setAuthState(prev => ({ ...prev, isLoading: false }));
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        clearAuth();
      }
    };

    initializeAuth();
  }, []);

  // Clear authentication state
  const clearAuth = useCallback(() => {
    removeStorageItem(STORAGE_KEYS.AUTH_TOKEN);
    removeStorageItem(STORAGE_KEYS.USER_DATA);
    setAuthState({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
    });
  }, []);

  // Sign in with wallet
  const signIn = useCallback(async () => {
    if (!isConnected || !account) {
      toast.error('Please connect your wallet first');
      return false;
    }

    try {
      setAuthState(prev => ({ ...prev, isLoading: true }));

      // Generate nonce
      const nonceResponse = await apiService.generateNonce(account);
      const nonce = nonceResponse.nonce;

      // Request signature from wallet
      const message = `Welcome to Metaverse! Please sign this message to authenticate.\n\nNonce: ${nonce}`;
      
      // This would normally use the Web3 signer
      // For demo purposes, we'll simulate the signature
      const signature = `0x${Math.random().toString(16).substr(2, 64)}`;

      // Authenticate with backend
      const authResponse = await apiService.authenticateWallet(account, signature, nonce);

      if (authResponse.success) {
        // Store auth data
        setStorageItem(STORAGE_KEYS.AUTH_TOKEN, authResponse.token);
        setStorageItem(STORAGE_KEYS.USER_DATA, authResponse.user);

        setAuthState({
          user: authResponse.user,
          token: authResponse.token,
          isLoading: false,
          isAuthenticated: true,
        });

        toast.success('Successfully signed in!');
        return true;
      } else {
        throw new Error('Authentication failed');
      }
    } catch (error: any) {
      console.error('Sign in error:', error);
      toast.error(error.message || 'Failed to sign in');
      setAuthState(prev => ({ ...prev, isLoading: false }));
      return false;
    }
  }, [isConnected, account]);

  // Register new user
  const register = useCallback(async (userData: any) => {
    if (!isConnected || !account) {
      toast.error('Please connect your wallet first');
      return false;
    }

    try {
      setAuthState(prev => ({ ...prev, isLoading: true }));

      const response = await apiService.registerUser(account, userData);

      if (response.success) {
        // Store auth data
        setStorageItem(STORAGE_KEYS.AUTH_TOKEN, response.token);
        setStorageItem(STORAGE_KEYS.USER_DATA, response.user);

        setAuthState({
          user: response.user,
          token: response.token,
          isLoading: false,
          isAuthenticated: true,
        });

        toast.success('Account created successfully!');
        return true;
      } else {
        throw new Error('Registration failed');
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      toast.error(error.message || 'Failed to create account');
      setAuthState(prev => ({ ...prev, isLoading: false }));
      return false;
    }
  }, [isConnected, account]);

  // Sign out
  const signOut = useCallback(() => {
    clearAuth();
    disconnect();
    toast.success('Signed out successfully');
  }, [clearAuth, disconnect]);

  // Update user profile
  const updateProfile = useCallback(async (data: any) => {
    if (!authState.isAuthenticated) {
      toast.error('Please sign in first');
      return false;
    }

    try {
      const response = await apiService.updateUserProfile(data);

      if (response.success) {
        const updatedUser = { ...authState.user, ...response.user };
        setStorageItem(STORAGE_KEYS.USER_DATA, updatedUser);
        setAuthState(prev => ({ ...prev, user: updatedUser }));
        toast.success('Profile updated successfully!');
        return true;
      } else {
        throw new Error('Profile update failed');
      }
    } catch (error: any) {
      console.error('Profile update error:', error);
      toast.error(error.message || 'Failed to update profile');
      return false;
    }
  }, [authState.isAuthenticated, authState.user]);

  // Refresh token
  const refreshToken = useCallback(async () => {
    if (!authState.token) return false;

    try {
      const response = await apiService.refreshToken(authState.token);

      if (response.success) {
        setStorageItem(STORAGE_KEYS.AUTH_TOKEN, response.token);
        setAuthState(prev => ({ ...prev, token: response.token }));
        return true;
      } else {
        clearAuth();
        return false;
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      clearAuth();
      return false;
    }
  }, [authState.token, clearAuth]);

  return {
    ...authState,
    signIn,
    register,
    signOut,
    updateProfile,
    refreshToken,
    clearAuth,
  };
};
