/**
 * StellarSpark On-Chain Transaction Monitor & Fee Sponsor Utility CLI
 * 
 * This is an open-source community utility tool built using @stellar/stellar-sdk.
 * It connects to the Stellar Testnet, fetches account states, streams live payments
 * in real-time, and showcases how to construct Fee-Bumped transactions for gasless Web3 UX.
 * 
 * Usage:
 *   node scripts/stellar-tx-monitor.js <Stellar-Public-Key>
 */

const { Server, Keypair, TransactionBuilder, Networks, Asset, Operation } = require('@stellar/stellar-sdk');

const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const server = new Server(HORIZON_URL);

// Demo public key if none provided (Sarah Jenkins' verified wallet)
const DEFAULT_PUBLIC_KEY = 'GB37FRAOFTEDX5JYNAWQWX2LSMTGUKQPT62UBUBYJLMU2MKWNKRACFY6';

async function run() {
  const publicKey = process.argv[2] || DEFAULT_PUBLIC_KEY;

  console.clear();
  console.log('================================================================');
  console.log('⚡ STELLARSPARK ON-CHAIN TRANSACTION AUDITOR & SPONSOR CLI ⚡');
  console.log('================================================================');
  console.log(`Connecting to Horizon Node: ${HORIZON_URL}...`);

  try {
    // 1. Fetch account details
    const account = await server.loadAccount(publicKey);
    console.log(`\n✓ Connected Successfully to Stellar Testnet`);
    console.log(`Auditing Address: ${publicKey}`);
    console.log('\n--- Active Balances & Trustlines ---');
    
    account.balances.forEach(b => {
      const type = b.asset_type === 'native' ? 'NATIVE XLM' : `${b.asset_code} (Issued by ${b.asset_issuer.slice(0, 6)}...)`;
      console.log(` • Balance: ${parseFloat(b.balance).toFixed(4)} - Type: ${type}`);
    });

    console.log('\n--- Advanced Feature Demonstration: Fee Sponsorship ---');
    console.log('Constructing a gasless Fee-Bump wrapper blueprint...');
    
    // Demonstrate Fee Bump building in-code
    const dummySource = Keypair.random();
    const dummySponsor = Keypair.random();
    
    console.log(` • User Wallet:    ${dummySource.publicKey()}`);
    console.log(` • Sponsor Wallet: ${dummySponsor.publicKey()} (Subsidizes Gas)`);

    // Builder inner tx
    const innerTx = new TransactionBuilder(
      new class {
        constructor() {
          this.sequence = '1';
        }
        sequenceNumber() { return this.sequence; }
        incrementSequenceNumber() { this.sequence = (parseInt(this.sequence) + 1).toString(); }
      }(), 
      {
        fee: '0',
        networkPassphrase: Networks.TESTNET
      }
    )
      .addOperation(Operation.payment({
        destination: DEFAULT_PUBLIC_KEY,
        asset: Asset.native(),
        amount: '10.0000000'
      }))
      .setTimeout(180)
      .build();

    // Wrap in outer fee bump
    const feeBump = TransactionBuilder.buildFeeBumpTransaction(
      dummySponsor,
      '200', // Sponsor pays 200 stroops (0.0002 XLM)
      innerTx,
      Networks.TESTNET
    );

    console.log('✓ Fee-Bump envelope constructed successfully in memory!');
    console.log(` • Outer transaction fee source is now: ${feeBump.feeSource}`);
    console.log(` • Inner transaction signature count: ${feeBump.innerTransaction.signatures.length}`);
    console.log('This code patterns powers StellarSpark\'s premium gasless transactions.');

    // 2. Stream live payments for the account
    console.log('\n================================================================');
    console.log(`📡 STREAMING LIVE PAYMENTS FOR THE ACCOUNT (Ctrl+C to exit)...`);
    console.log('================================================================');
    
    const closeStream = server.payments()
      .forAccount(publicKey)
      .cursor('now')
      .stream({
        onmessage: function(payment) {
          const isSender = payment.source_account === publicKey;
          const direction = isSender ? '➔ SENT' : '➔ RECEIVED';
          const asset = payment.asset_type === 'native' ? 'XLM' : payment.asset_code;
          const party = isSender ? payment.to : payment.from;
          
          console.log(`\n[NEW TRANSACTION DETECTED]`);
          console.log(` • Type:      ${payment.type.toUpperCase()} (${direction})`);
          console.log(` • Amount:    ${parseFloat(payment.amount).toFixed(2)} ${asset}`);
          console.log(` • Party:     ${party}`);
          console.log(` • Tx Hash:   ${payment.transaction_hash}`);
          console.log(` • Timestamp: ${payment.created_at}`);
          console.log('---------------------------------------------------------');
        },
        onerror: function(error) {
          console.error('Horizon streaming error caught:', error.message || error);
        }
      });

    // Handle process termination to close socket stream cleanly
    process.on('SIGINT', () => {
      console.log('\nClosing stream connection. Goodbye!');
      closeStream();
      process.exit();
    });

  } catch (error) {
    console.error(`\n✖ Connection Failed:`, error.message || error);
    process.exit(1);
  }
}

run();
