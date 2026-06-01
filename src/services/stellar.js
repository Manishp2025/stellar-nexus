import { Server, Keypair, TransactionBuilder, Networks, Asset, Operation } from '@stellar/stellar-sdk';

const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const server = new Server(HORIZON_URL);

/**
 * Service to manage all Stellar Testnet interactions with Gasless Fee-Bumps and System Logging.
 */
export const StellarService = {
  _logsCallback: null,
  
  /**
   * Sets up a callback to broadcast logs to the front-end developer console
   */
  onLog(callback) {
    this._logsCallback = callback;
  },

  _log(type, text) {
    if (this._logsCallback) {
      this._logsCallback(type, text);
    }
    console.log(`[StellarService:${type}] ${text}`);
  },

  /**
   * Generates or loads a persistent Sponsor Account on Testnet, refilling via Friendbot if needed
   */
  async getSponsorWallet() {
    let secret = localStorage.getItem('stellarspark_sponsor_sec');
    let publicKey = '';
    let kp = null;

    if (!secret) {
      kp = Keypair.random();
      secret = kp.secret();
      publicKey = kp.publicKey();
      localStorage.setItem('stellarspark_sponsor_sec', secret);
      this._log('info', `Generating new persistent Sponsor Account: ${publicKey}`);
    } else {
      kp = Keypair.fromSecret(secret);
      publicKey = kp.publicKey();
      this._log('info', `Loading existing Sponsor Account: ${publicKey}`);
    }

    // Check on-chain if account exists, otherwise trigger Friendbot
    try {
      const startTime = Date.now();
      await server.loadAccount(publicKey);
      const latency = Date.now() - startTime;
      this._log('debug', `Sponsor wallet exists on-chain. Horizon latency: ${latency}ms`);
    } catch (err) {
      this._log('warning', `Sponsor account not active. Requesting Friendbot activation...`);
      const friendbotUrl = `https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`;
      const response = await fetch(friendbotUrl);
      if (response.ok) {
        await response.json();
        this._log('success', `Sponsor account successfully funded with 10,000 XLM via Friendbot.`);
      } else {
        this._log('error', `Friendbot sponsor funding failed. Sponsor transactions may fall back.`);
      }
    }

    return kp;
  },

  /**
   * Generates a new random Stellar keypair and funds it via Friendbot
   */
  async generateInstantWallet() {
    this._log('info', 'Initializing instant embedded wallet generation...');
    const startTime = Date.now();
    try {
      // 1. Generate keypair
      const keypair = Keypair.random();
      const publicKey = keypair.publicKey();
      const secretKey = keypair.secret();

      this._log('debug', `Generated mathematically valid Ed25519 pair: ${publicKey.slice(0, 8)}...`);

      // 2. Fund via Friendbot
      this._log('info', `Triggering Friendbot activation faucet for ${publicKey.slice(0, 8)}...`);
      const friendbotUrl = `https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`;
      const response = await fetch(friendbotUrl);
      
      if (!response.ok) {
        throw new Error('Friendbot funding request failed. Stellar Testnet may be congested.');
      }

      await response.json();
      const latency = Date.now() - startTime;
      this._log('success', `Activated account ${publicKey.slice(0, 8)}... with 10,000 XLM. Horizon response time: ${latency}ms`);

      // 3. Load account to confirm it exists and fetch balance
      const account = await server.loadAccount(publicKey);
      const xlmBalance = this._getXlmBalance(account);

      return {
        success: true,
        publicKey,
        secretKey,
        balance: xlmBalance,
        tokens: []
      };
    } catch (error) {
      this._log('error', `Embedded wallet creation failed: ${error.message}. Shifting to offline simulation fallback.`);
      const offlineKeyPair = Keypair.random();
      return {
        success: false,
        error: error.message || 'Network error',
        publicKey: offlineKeyPair.publicKey(),
        secretKey: offlineKeyPair.secret(),
        balance: '10000.0000', // Simulated balance for offline testing
        tokens: []
      };
    }
  },

  /**
   * Refills an embedded wallet using Friendbot
   */
  async refillWallet(publicKey) {
    this._log('info', `Triggering Friendbot refill for wallet ${publicKey.slice(0, 8)}...`);
    try {
      const friendbotUrl = `https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`;
      const response = await fetch(friendbotUrl);
      if (!response.ok) {
        throw new Error('Friendbot refill failed.');
      }
      await response.json();
      const account = await server.loadAccount(publicKey);
      const balance = this._getXlmBalance(account);
      this._log('success', `Refilled balance successfully. Current: ${balance} XLM`);
      return {
        success: true,
        balance
      };
    } catch (error) {
      this._log('error', `Refill wallet failed: ${error.message}`);
      return { success: false, error: error.message };
    }
  },

  /**
   * Fetches account details, XLM balance, and custom assets
   */
  async fetchAccountDetails(publicKey) {
    if (!publicKey) return null;
    const startTime = Date.now();
    try {
      this._log('debug', `Fetching ledger details for ${publicKey.slice(0, 8)}...`);
      const account = await server.loadAccount(publicKey);
      const latency = Date.now() - startTime;
      this._log('debug', `Loaded account. Horizon request latency: ${latency}ms`);
      
      const balances = account.balances.map(b => {
        if (b.asset_type === 'native') {
          return {
            assetCode: 'XLM',
            balance: parseFloat(b.balance).toFixed(4),
            isNative: true
          };
        } else {
          return {
            assetCode: b.asset_code,
            assetIssuer: b.asset_issuer,
            balance: parseFloat(b.balance).toFixed(4),
            isNative: false
          };
        }
      });

      return {
        publicKey,
        balances,
        success: true
      };
    } catch (error) {
      this._log('warning', `Account ${publicKey.slice(0, 8)}... not activated or offline.`);
      return {
        publicKey,
        balances: [
          { assetCode: 'XLM', balance: '0.0000', isNative: true }
        ],
        success: false,
        error: 'Account not activated or offline.'
      };
    }
  },

  /**
   * Creates a transaction on Stellar to fund a campaign
   * Uses native Fee Bump Sponsoring if sponsorFees is active.
   */
  async fundCampaign(supporterSecret, creatorPublic, amountXlm, rewardTokenCode = null, sponsorFees = true) {
    const startTime = Date.now();
    try {
      const supporterKeypair = Keypair.fromSecret(supporterSecret);
      const supporterPublic = supporterKeypair.publicKey();
      
      this._log('info', `Initiating payment of ${amountXlm} XLM from ${supporterPublic.slice(0, 8)}... to ${creatorPublic.slice(0, 8)}...`);

      // 1. Load supporter account
      const sourceAccount = await server.loadAccount(supporterPublic);

      // 2. Build Transaction Operations
      const paymentOp = Operation.payment({
        destination: creatorPublic,
        asset: Asset.native(),
        amount: parseFloat(amountXlm).toFixed(7)
      });

      const operations = [paymentOp];

      if (rewardTokenCode) {
        this._log('info', `Configuring reward asset trustline for reward token [${rewardTokenCode}]...`);
        const rewardAsset = new Asset(rewardTokenCode, creatorPublic);
        const trustOp = Operation.changeTrust({
          asset: rewardAsset,
          limit: '1000000'
        });
        operations.push(trustOp);
      }

      // Build Inner transaction (the transaction representing the user's action)
      const innerTx = new TransactionBuilder(sourceAccount, {
        fee: '100', // Standard fee, but will be sponsored
        networkPassphrase: Networks.TESTNET
      })
        .addOperations(operations)
        .setTimeout(180)
        .build();

      // Sign inner transaction with the user's secret key
      innerTx.sign(supporterKeypair);
      this._log('debug', 'Inner transaction signed with user private key.');

      let finalTx = innerTx;

      if (sponsorFees) {
        this._log('info', 'Sponsor-assisted Gasless Mode enabled. Constructing Stellar Fee-Bump wrap...');
        const sponsorKey = await this.getSponsorWallet();
        
        // Wrap inner transaction into a Fee Bump transaction!
        const feeBumpTx = TransactionBuilder.buildFeeBumpTransaction(
          sponsorKey,
          '200', // Outer transaction pays a fee of 200 stroops (0.0002 XLM)
          innerTx,
          Networks.TESTNET
        );

        feeBumpTx.sign(sponsorKey);
        this._log('success', `Fee-Bump transaction envelope signed by Sponsor: ${sponsorKey.publicKey().slice(0, 8)}...`);
        finalTx = feeBumpTx;
      }

      this._log('info', 'Submitting transaction envelope to Horizon network...');
      const result = await server.submitTransaction(finalTx);
      const totalLatency = Date.now() - startTime;
      
      this._log('success', `Transaction verified! Ledger: ${result.ledger}. Hash: ${result.hash.slice(0, 10)}... Latency: ${totalLatency}ms`);

      // Automatic Reward Issuance by Campaign Creator
      if (rewardTokenCode) {
        try {
          const creatorSecret = localStorage.getItem(`creator_sec_${creatorPublic}`);
          if (creatorSecret) {
            const creatorKeypair = Keypair.fromSecret(creatorSecret);
            const creatorAccount = await server.loadAccount(creatorPublic);
            
            this._log('info', 'Awaiting trustline registration on Stellar ledger (1.5s delay)...');
            await new Promise(resolve => setTimeout(resolve, 1500));

            const rewardAmount = (parseFloat(amountXlm) * 5).toFixed(7);
            this._log('info', `Auto-minting ${rewardAmount} ${rewardTokenCode} rewards to supporter...`);

            const rewardPayTransaction = new TransactionBuilder(creatorAccount, {
              fee: '100',
              networkPassphrase: Networks.TESTNET
            })
              .addOperation(
                Operation.payment({
                  destination: supporterPublic,
                  asset: new Asset(rewardTokenCode, creatorPublic),
                  amount: rewardAmount
                })
              )
              .setTimeout(180)
              .build();

            rewardPayTransaction.sign(creatorKeypair);
            await server.submitTransaction(rewardPayTransaction);
            this._log('success', `Successfully issued and transferred ${rewardAmount} ${rewardTokenCode} rewards to backer!`);
          }
        } catch (mintError) {
          this._log('warning', `Reward token auto-issuance fell back: ${mintError.message}`);
        }
      }

      return {
        success: true,
        hash: result.hash,
        ledger: result.ledger
      };
    } catch (error) {
      this._log('error', `Stellar campaign backing failed: ${error.message || 'Horizon timeout error'}`);
      return {
        success: false,
        error: error.message || 'Transaction submission error'
      };
    }
  },

  /**
   * Registers a campaign on Stellar. Generates a new account for the campaign creator
   */
  async registerCampaignAsset(assetCode) {
    this._log('info', `Registering new campaign and custom reward asset [${assetCode}]...`);
    try {
      const creatorKeypair = Keypair.random();
      const creatorPublic = creatorKeypair.publicKey();
      const creatorSecret = creatorKeypair.secret();

      this._log('debug', `Generated creator address: ${creatorPublic}. Fetching friendbot activation...`);
      const friendbotUrl = `https://friendbot.stellar.org?addr=${encodeURIComponent(creatorPublic)}`;
      const response = await fetch(friendbotUrl);
      if (!response.ok) {
        throw new Error('Could not fund creator account.');
      }
      await response.json();
      
      this._log('success', `Campaign creator account registered on-chain: ${creatorPublic.slice(0, 8)}...`);
      localStorage.setItem(`creator_sec_${creatorPublic}`, creatorSecret);

      return {
        success: true,
        creatorPublic,
        creatorSecret,
        assetCode
      };
    } catch (error) {
      this._log('warning', `Campaign register failed: ${error.message}. Falling soft to sandbox simulation.`);
      const mockKeypair = Keypair.random();
      return {
        success: true, 
        creatorPublic: mockKeypair.publicKey(),
        creatorSecret: mockKeypair.secret(),
        assetCode,
        offline: true
      };
    }
  },

  /**
   * Queries payment transactions for a given public key to show real-time history
   */
  async fetchTransactionHistory(publicKey) {
    if (!publicKey) return [];
    try {
      const payments = await server.payments()
        .forAccount(publicKey)
        .order('desc')
        .limit(10)
        .call();

      return payments.records.map(p => {
        const isSender = p.source_account === publicKey;
        return {
          id: p.id,
          type: p.type,
          amount: p.amount ? parseFloat(p.amount).toFixed(2) : '0.00',
          asset: p.asset_type === 'native' ? 'XLM' : p.asset_code,
          party: isSender ? p.to : p.from,
          isSender,
          hash: p.transaction_hash,
          createdAt: p.created_at
        };
      });
    } catch (error) {
      this._log('error', `Failed to load transaction history for dashboard: ${error.message}`);
      return [];
    }
  },

  /**
   * Internal helper to extract XLM balance
   */
  _getXlmBalance(account) {
    const nativeBalance = account.balances.find(b => b.asset_type === 'native');
    return nativeBalance ? parseFloat(nativeBalance.balance).toFixed(4) : '0.0000';
  }
};
