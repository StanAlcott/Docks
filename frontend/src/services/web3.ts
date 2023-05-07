import { ethers } from 'ethers';
import { create } from 'zustand';

interface Web3State {
  provider: ethers.BrowserProvider | null;
  signer: ethers.JsonRpcSigner | null;
  account: string | null;
  chainId: number | null;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
}

interface Web3Actions {
  connect: () => Promise<void>;
  disconnect: () => void;
  switchChain: (chainId: number) => Promise<void>;
  signMessage: (message: string) => Promise<string>;
  getBalance: (address?: string) => Promise<string>;
  waitForTransaction: (txHash: string) => Promise<ethers.TransactionReceipt>;
  setError: (error: string | null) => void;
  setLoading: (loading: boolean) => void;
}

type Web3Store = Web3State & Web3Actions;

export const useWeb3Store = create<Web3Store>((set, get) => ({
  provider: null,
  signer: null,
  account: null,
  chainId: null,
  isConnected: false,
  isLoading: false,
  error: null,

  connect: async () => {
    try {
      set({ isLoading: true, error: null });

      if (!window.ethereum) {
        throw new Error('No Ethereum provider found. Please install MetaMask.');
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      const signer = await provider.getSigner();
      const network = await provider.getNetwork();

      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts found. Please connect your wallet.');
      }

      set({
        provider,
        signer,
        account: accounts[0],
        chainId: Number(network.chainId),
        isConnected: true,
        isLoading: false,
      });

      // Listen for account changes
      window.ethereum.on('accountsChanged', (accounts: string[]) => {
        if (accounts.length === 0) {
          get().disconnect();
        } else {
          set({ account: accounts[0] });
        }
      });

      // Listen for chain changes
      window.ethereum.on('chainChanged', (chainId: string) => {
        set({ chainId: parseInt(chainId, 16) });
      });

    } catch (error: any) {
      set({
        error: error.message,
        isLoading: false,
        isConnected: false,
      });
      throw error;
    }
  },

  disconnect: () => {
    set({
      provider: null,
      signer: null,
      account: null,
      chainId: null,
      isConnected: false,
      error: null,
    });
  },

  switchChain: async (chainId: number) => {
    try {
      const { provider } = get();
      if (!provider) throw new Error('No provider connected');

      await provider.send('wallet_switchEthereumChain', [
        { chainId: `0x${chainId.toString(16)}` },
      ]);

      const network = await provider.getNetwork();
      set({ chainId: Number(network.chainId) });
    } catch (error: any) {
      if (error.code === 4902) {
        // Chain not added to wallet
        throw new Error('Please add this network to your wallet first.');
      }
      throw error;
    }
  },

  signMessage: async (message: string) => {
    try {
      const { signer } = get();
      if (!signer) throw new Error('No signer available');

      const signature = await signer.signMessage(message);
      return signature;
    } catch (error: any) {
      throw new Error(`Failed to sign message: ${error.message}`);
    }
  },

  getBalance: async (address?: string) => {
    try {
      const { provider, account } = get();
      if (!provider) throw new Error('No provider connected');

      const targetAddress = address || account;
      if (!targetAddress) throw new Error('No address provided');

      const balance = await provider.getBalance(targetAddress);
      return ethers.formatEther(balance);
    } catch (error: any) {
      throw new Error(`Failed to get balance: ${error.message}`);
    }
  },

  waitForTransaction: async (txHash: string) => {
    try {
      const { provider } = get();
      if (!provider) throw new Error('No provider connected');

      const receipt = await provider.waitForTransaction(txHash);
      if (!receipt) throw new Error('Transaction failed');

      return receipt;
    } catch (error: any) {
      throw new Error(`Transaction failed: ${error.message}`);
    }
  },

  setError: (error: string | null) => set({ error }),
  setLoading: (isLoading: boolean) => set({ isLoading }),
}));

// Contract interaction utilities
export class ContractService {
  private provider: ethers.BrowserProvider | null = null;
  private signer: ethers.JsonRpcSigner | null = null;

  constructor() {
    const store = useWeb3Store.getState();
    this.provider = store.provider;
    this.signer = store.signer;
  }

  async getContract(address: string, abi: any[]) {
    if (!this.signer) {
      throw new Error('No signer available');
    }
    return new ethers.Contract(address, abi, this.signer);
  }

  async readContract(address: string, abi: any[], method: string, ...args: any[]) {
    if (!this.provider) {
      throw new Error('No provider available');
    }
    
    const contract = new ethers.Contract(address, abi, this.provider);
    return await contract[method](...args);
  }

  async writeContract(address: string, abi: any[], method: string, ...args: any[]) {
    if (!this.signer) {
      throw new Error('No signer available');
    }
    
    const contract = new ethers.Contract(address, abi, this.signer);
    const tx = await contract[method](...args);
    return await tx.wait();
  }
}

// Utility functions
export const formatAddress = (address: string): string => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

export const formatBalance = (balance: string, decimals = 4): string => {
  const num = parseFloat(balance);
  if (num === 0) return '0';
  if (num < 0.0001) return '< 0.0001';
  return num.toFixed(decimals);
};

export const parseEther = (value: string): bigint => {
  return ethers.parseEther(value);
};

export const formatEther = (value: bigint | string): string => {
  return ethers.formatEther(value);
};

export const isValidAddress = (address: string): boolean => {
  return ethers.isAddress(address);
};

export const isValidChainId = (chainId: number): boolean => {
  const supportedChains = [1, 5, 31337]; // Mainnet, Goerli, Local
  return supportedChains.includes(chainId);
};

export default useWeb3Store;
