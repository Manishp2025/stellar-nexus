# Technical Architecture: StellarSpark Production Scaling

StellarSpark is an enterprise-grade, high-fidelity Web3 Crowdfunding platform engineered to operate on the **Stellar Testnet**. It enables creators to raise funds in native Stellar Lumens (XLM) and instantly issues custom digital assets to backers.

This document details the production-ready architecture, gasless fee sponsorship flows, live log streaming layers, and security barriers implemented in the Level 6 scaling upgrade.

---

## Technical Overview & Core Architecture

The following diagram illustrates how StellarSpark interacts with the client's browser, the Friendbot activation faucet, the Sponsor Account (fee-bump source), and the Stellar Horizon network validators:

```mermaid
graph TD
    User([Backer or Creator]) -->|Interact| UI[StellarSpark UI: React/Vite]
    UI -->|Navigate Tabs| Tabs{Active Router Tab}
    
    Tabs -->|Explorer| Campaigns[Campaigns Grid + Search & Pagination]
    Tabs -->|Metrics| Dashboard[MetricsDashboard: SVG Charts]
    Tabs -->|Security| Audit[SecurityAudit: Compliance Indicators]
    
    UI -->|Configure| Context[WalletContext.jsx: State Manager]
    Context -->|Toggle Settings| SponsorState{Sponsor Fees Active?}
    
    %% Wallet & Signing
    Context -->|Option A| Freighter[Freighter Wallet Web3 Bridge]
    Context -->|Option B| Embedded[Instant Embedded Wallet]
    
    %% Horizon Interactions
    Context -->|API Calls + Stream Logs| StellarService[stellar.js Service Layer]
    StellarService -->|Refill Faucet GET| Friendbot[Stellar Friendbot API]
    
    %% Advanced Fee Bump Sponsorship
    SponsorState -->|YES| FeeBump[TransactionBuilder.buildFeeBumpTransaction]
    SponsorState -->|NO| Standard[Standard Direct Transaction]
    
    FeeBump -->|Subsidized Broadcast| Horizon[Stellar Horizon Testnet API]
    Standard -->|Direct Broadcast| Horizon
    
    %% Stellar Network Ledger
    Horizon -->|Confirm Blocks| Ledger[(Stellar Testnet Ledger)]
    StellarService -.->|WebSocket Payments Stream| Monitor[scripts/stellar-tx-monitor.js CLI]
```

---

## Advanced Stellar Features & Upgrades

StellarSpark utilizes native, on-chain features of the Stellar Network to achieve seamless production readiness:

### 1. Gasless Fee Sponsorship (Fee Bump Transactions)
To satisfy the Black Belt requirements, StellarSpark implements protocol-level **Gasless Transactions** using Stellar's native **Fee Bump Transactions** (Protocol 19+).
- **Inner Transaction**: Created on behalf of the user, specifying operations like backing a campaign (`Operation.payment`) and setting up trustlines (`Operation.changeTrust`). It is signed with the user's secure key.
- **Outer Wrapper**: Built via `TransactionBuilder.buildFeeBumpTransaction`, assigning our pre-funded **Sponsor Account** as the fee source.
- **Cryptographic Envelopes**: Signed by the Sponsor Key, then submitted to Horizon. The ledger executes the inner payment and trustlines, but deducts the transaction fee (e.g. 0.0002 XLM) solely from the Sponsor Wallet.
- **Friendbot Auto-refuel**: The service automatically checks on-chain sponsor balances. If the wallet is depleted or inactive, it triggers a background Friendbot api handshake to top up the sponsor wallet with 10,000 XLM.

### 2. Live Monitoring & System Logs streaming
StellarSpark builds a real-time event broker inside `stellar.js`.
- **Observer Hook**: The UI hooks into `StellarService.onLog()`.
- **System Logs Drawer**: Streams color-coded debugging statements:
  - `[INFO]`: System state updates, ledger checks.
  - `[SUCCESS]`: Transactions confirmed on-chain, reward assets successfully transferred.
  - `[WARNING]`: Sandbox fallbacks, network delays.
  - `[ERROR]`: Horizon rejection codes, connection timeout alerts.
  - `[DEBUG]`: Raw keypair creations, unsigned XDR structures.
- **Latency Measurements**: Handshake speeds with Horizon pings are calculated dynamically for network health transparency.

### 3. High-Performance Search Indexing & Slicing
To prevent browser memory lag when rendering dozens of campaigns:
- **Campaign Indexing**: Restructures filter categories (Green Energy, Web3, Tech, Community) and string keyword queries.
- **Multi-Criteria Sorting**: Implements custom sorting algorithm (Raised amounts, Goal targets, Urgencies).
- **Pagination**: Slices search results, rendering exactly **3 cards per page** with responsive pagination controls.

---

## Production Security Parameters

StellarSpark establishes a robust security design system to achieve absolute sandbox safety:

### Ephemeral In-Memory Key Sandboxing
- Secret keys are never serialized, written to disk, or committed to `localStorage` in clear text.
- Keys are loaded into transient React states strictly during on-chain signing (`TransactionBuilder.build().sign()`), then instantly garbage-collected from the heap.
- Limits exposure to XSS (Cross-Site Scripting) or memory scraper exploits.

### Inputs Regex Sanitization
- All custom asset codes are strictly parsed with standard `^[A-Z0-9]{2,12}$` expressions.
- Prevents transaction envelope format errors and on-chain overflows.
- Sanitizes donation inputs to prevent floating point exploit issues.

### Connection Security
- Communicates exclusively over encrypted **HTTPS/TLS 1.3** and **WSS** connections directly to official Stellar Horizon network validators.
- Enforces strict origin origins to block CSRF requests.
