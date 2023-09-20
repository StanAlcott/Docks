import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useRouter } from 'next/router';

interface Web3State {
  account: string | null;
  provider: ethers.providers.Web3Provider | null;
  signer: ethers.Signer | null;
  chainId: number | null;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
}

interface Web3Actions {
  connect: () => Promise<void>;
  disconnect: () => void;
  switchChain: (chainId: number) => Promise<void>;
  addToken: (tokenAddress: string, symbol: string, decimals: number) => Promise<void>;
}

const SUPPORTED_CHAINS = {
  1: { name: 'Ethereum Mainnet', rpc: 'https://mainnet.infura.io/v3/' },
  137: { name: 'Polygon', rpc: 'https://polygon-rpc.com' },
  56: { name: 'BSC', rpc: 'https://bsc-dataseed.binance.org' },
  42161: { name: 'Arbitrum', rpc: 'https://arb1.arbitrum.io/rpc' },
  10: { name: 'Optimism', rpc: 'https://mainnet.optimism.io' },
};

export const useWeb3 = (): Web3State & Web3Actions => {
  const router = useRouter();
  const [state, setState] = useState<Web3State>({
    account: null,
    provider: null,
    signer: null,
    chainId: null,
    isConnected: false,
    isLoading: false,
    error: null,
  });

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setState(prev => ({ ...prev, error: 'MetaMask not installed' }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      const signer = provider.getSigner();
      const network = await provider.getNetwork();

      setState(prev => ({
        ...prev,
        account: accounts[0],
        provider,
        signer,
        chainId: network.chainId,
        isConnected: true,
        isLoading: false,
      }));

      // Store connection state
      localStorage.setItem('walletConnected', 'true');
    } catch (error: any) {
      setState(prev => ({
        ...prev,
        error: error.message,
        isLoading: false,
      }));
    }
  }, []);

  const disconnect = useCallback(() => {
    setState({
      account: null,
      provider: null,
      signer: null,
      chainId: null,
      isConnected: false,
      isLoading: false,
      error: null,
    });

    localStorage.removeItem('walletConnected');
  }, []);

  const switchChain = useCallback(async (chainId: number) => {
    if (!window.ethereum) {
      setState(prev => ({ ...prev, error: 'MetaMask not installed' }));
      return;
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${chainId.toString(16)}` }],
      });
    } catch (error: any) {
      // If chain is not added, try to add it
      if (error.code === 4902) {
        const chain = SUPPORTED_CHAINS[chainId as keyof typeof SUPPORTED_CHAINS];
        if (chain) {
          try {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [
                {
                  chainId: `0x${chainId.toString(16)}`,
                  chainName: chain.name,
                  rpcUrls: [chain.rpc],
                },
              ],
            });
          } catch (addError: any) {
            setState(prev => ({ ...prev, error: addError.message }));
          }
        }
      } else {
        setState(prev => ({ ...prev, error: error.message }));
      }
    }
  }, []);

  const addToken = useCallback(async (
    tokenAddress: string,
    symbol: string,
    decimals: number
  ) => {
    if (!window.ethereum) {
      setState(prev => ({ ...prev, error: 'MetaMask not installed' }));
      return;
    }

    try {
      await window.ethereum.request({
        method: 'wallet_watchAsset',
        params: {
          type: 'ERC20',
          options: {
            address: tokenAddress,
            symbol,
            decimals,
          },
        },
      });
    } catch (error: any) {
      setState(prev => ({ ...prev, error: error.message }));
    }
  }, []);

  // Check connection on mount
  useEffect(() => {
    const checkConnection = async () => {
      if (!window.ethereum) return;

      const wasConnected = localStorage.getItem('walletConnected');
      if (!wasConnected) return;

      try {
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        const accounts = await provider.listAccounts();
        
        if (accounts.length > 0) {
          const signer = provider.getSigner();
          const network = await provider.getNetwork();

          setState(prev => ({
            ...prev,
            account: accounts[0],
            provider,
            signer,
            chainId: network.chainId,
            isConnected: true,
          }));
        }
      } catch (error) {
        localStorage.removeItem('walletConnected');
      }
    };

    checkConnection();
  }, []);

  // Listen for account changes
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnect();
      } else {
        setState(prev => ({ ...prev, account: accounts[0] }));
      }
    };

    const handleChainChanged = (chainId: string) => {
      setState(prev => ({ ...prev, chainId: parseInt(chainId, 16) }));
      // Reload page to reset contracts
      window.location.reload();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, [disconnect]);

  return {
    ...state,
    connect,
    disconnect,
    switchChain,
    addToken,
  };
};

export default useWeb3;
