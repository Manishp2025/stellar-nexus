# StellarSpark ⚡ User Guide & Technical Documentation

Welcome to the official StellarSpark User Guide and Technical Documentation. StellarSpark is an enterprise-grade, high-fidelity Web3 Crowdfunding platform built on the **Stellar Testnet** using React 19, Vite, and `@stellar/stellar-sdk` (v15.1.0).

---

## 🚀 1. Frictionless Onboarding

StellarSpark removes the cognitive friction of Web3 developer onboarding via a dual-wallet architecture:

### Instant Embedded Wallet
- **How it works**: Clicking **"Instant Embedded Wallet"** generates a mathematically valid Ed25519 cryptographic keypair locally inside your browser.
- **Ledger Activation**: The application makes an API request to Stellar's official **Friendbot faucet** to fund the public address with **10,000 XLM** on-chain, activating the account instantly.
- **Persistence**: Your public key is saved in client cache to persist sessions, but private keys are isolated.

### Freighter Wallet Extension
- **How it works**: Clicking **"Freighter Wallet"** requests official browser extension approvals.
- **Fail-soft Sandbox**: If Freighter is not installed, the platform automatically initializes a beautiful simulated Freighter wallet with a demo balance to let developers test flows immediately without downloads.

---

## ⚡ 2. Advanced Feature: Gasless Fee Bump Sponsorship

In standard blockchain networks, users must hold native gas tokens to pay for transaction fees. In StellarSpark, we introduce **native Gasless Transactions** using Stellar's protocol-level **Fee Bump Transactions**.

### Architectural Flow:
1. **Inner Transaction**: The supporter defines a payment operation (e.g. backing a campaign with 50 XLM) and signs it with their embedded secret key. This constructs the *Inner Transaction* with a fee of 100 stroops.
2. **Fee-Bump Wrap**: The application wraps this inner transaction inside a *Fee Bump Transaction*. The outer source is configured as the **StellarSpark Sponsor Wallet**.
3. **Sponsor Sign**: The Sponsor Wallet signs the outer transaction with its secret key, agreeing to subsidize the transaction fee.
4. **Broadcast**: The wrapped envelope is transmitted to Horizon. The ledger executes the payment and mints the reward tokens from the backer's account, but **charges the fee exclusively to the Sponsor Wallet**. The backer pays 0 XLM in gas!

### How to Toggle Gasless Mode:
1. Expand the **System Log Console Drawer** at the bottom of the screen.
2. Toggle the **"Gasless Fee Bump"** checkbox.
   - **Active (Green)**: All campaign support operations are automatically sponsored (Zero Gas fees!).
   - **Inactive (Gray)**: Transactions are submitted directly, requiring the user to pay fees.

---

## 📡 3. Live Developer System Logs & Monitoring Console

For Demo Day and production monitoring, StellarSpark features a built-in interactive terminal drawer at the bottom of the viewport.

### Features:
- **Horizon Latency Monitor**: Real-time HTTP handshake response speeds measured in milliseconds.
- **Live Stream Logs**: A sliding stdout shell streaming exact service details, including:
  - Account cryptographic generation logs.
  - Friendbot faucet API responses.
  - Complete XDR transaction envelope construction details.
  - Fee-Bump wrap signatures.
  - Multi-operation payment and trustline ledger confirmations.
- **Sponsor Tracker**: Live balance checks on the active Sponsor Wallet.

---

## 🛠️ 4. Developer Command-Line Utility (Community Contribution)

StellarSpark supplies a fully functional Node CLI tool that other Stellar developers can use to inspect account assets and stream ledger events in their terminal.

### Setup and Running:
1. Navigate to the Level 6 directory:
   ```bash
   cd l6
   ```
2. Run the CLI tool with a Stellar public key (or omit to use the Sarah Jenkins demo account):
   ```bash
   node scripts/stellar-tx-monitor.js <Stellar-Public-Key>
   ```
3. **What it does**:
   - Queries the Horizon server to print active balances and trustlines in formatted bullet logs.
   - Outputs a coded demonstration showing how to write a Fee-Bump sponsored transaction.
   - Opens a live WebSocket stream to the Horizon ledger. Whenever a payment is made or received by that account on-chain, the terminal immediately prints a styled alert with amount, sender, receiver, and transaction hash.

---

## 🛡️ 5. Production Security Checklist

StellarSpark is built for enterprise compliance under the following security barriers:

- **Private Key Isolation**: Private keys are handled strictly inside volatile React application states during signing. Wiped immediately after transaction building.
- **Input regex validation**: Campaign asset code creations are strictly scrubbed against standard `^[A-Z0-9]{2,12}$` expressions.
- **HTTPS Transport Security**: Connects only via secure TLS 1.3 channels to official Horizon endpoints.
- **Friendbot rate defenses**: All Friendbot requests are wrapped in retry-backoff blocks to avoid freezing during network spikes.
