# ⚡ SolPulse v3.0 — Solana Mainnet v0 TX Debugger, Token-2022 Safety & RPC Telemetry

Built for the **Superteam Vietnam Build Station: Winter Challenge** (`Race Updates`).

Live Demo: `https://merry-heliotrope-53c0fa.netlify.app`

---

## Why SolPulse?
New Solana builders and users often open heavy block explorers and feel lost looking at raw base58 signatures, versioned lookup-table (`v0`) payloads, micro-lamports per Compute Unit, and Token-2022 extension flags. **SolPulse v3.0** requires **zero wallet connect** and turns live Solana Mainnet RPC responses into clear human-readable diagnostics.

---

## Features Shipped (v1 → v3)
- **v1.0 MVP:** Direct zero-dependency JSON-RPC wallet inspection (`getBalance`, `getSlot`, `getSignaturesForAddress`) + multi-RPC failover.
- **v2.0 Upgrade:** Live Priority Fee Estimator (`getRecentPrioritizationFees` at 25th / 50th / 90th percentiles) + `jsonParsed` SPL token decoding.
- **v3.0 Deep Debugger & RPC Relay:**
  1. **Real `getTransaction` (`maxSupportedTransactionVersion: 0`) Decoder:** Extracts exact wallet SOL & SPL net balance deltas (`meta.preBalances` / `postTokenBalances`), program CPI traces (Jupiter v6, Raydium, Orca, Pump.fun, System, SPL Token, Token-2022, ComputeBudget), compute units consumed, and base+priority fees.
  2. **Token-2022 & Mint Authority Safety Inspector:** Audits both `Tokenkeg...` and `TokenzQd...` mints for active Mint/Freeze authorities and Token-2022 extensions (e.g. `PYUSD`).
  3. **Serverless CORS-Free Solana RPC Relay (`netlify/functions/rpc.mjs`):** Strips browser `Origin` headers (fixing HTTP 403 blocks from official Solana RPC nodes) for whitelisted read-only methods, with fallback to PublicNode and optional user-supplied Helius/private RPC (`localStorage`).

---

## Key Engineering Lessons (What Broke & How We Fixed It)
1. **Browser `Origin` 403s & Method-Level Blocks:** Testing live showed `api.mainnet-beta.solana.com` returns `HTTP 403` when a browser `Origin` header is present, while `PublicNode` allows `getTransaction` from browsers but blocks `getTokenAccountsByOwner` (`-32602 Request blocked`). Routing read-only RPC calls through `/api/rpc` (Netlify Function) + client-side `postTokenBalances` fallback fixes both cleanly.
2. **Versioned (`v0`) Transactions:** Without `maxSupportedTransactionVersion: 0`, `getTransaction` fails on Jupiter/AMM transactions using Address Lookup Tables.
3. **`jsonParsed` Account Key Shapes:** In `jsonParsed` responses, `message.accountKeys` contains `{ pubkey, signer, writable }` objects rather than plain strings — normalizing both formats avoids silent balance-delta bugs.

---

## Run or Deploy
- **Static local test:** Open `public/index.html` directly in any browser (automatically falls back to CORS PublicNode + TX trace token extraction).
- **Full Netlify deploy (with `/api/rpc` serverless relay):** Deploy the repo root on Netlify (`netlify.toml` publishes `public/` and bundles `netlify/functions/rpc.mjs`).
