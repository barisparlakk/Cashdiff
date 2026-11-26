# Pollar MCP Gateway: proof of integration

CashDiff's Pollar app is configured through Pollar (dashboard + MCP Gateway) and read back through the **Pollar MCP Gateway** (`https://mcp.api.pollar.xyz/mcp`), authenticated with a Personal Access Token and connected to Claude Code as an MCP server (`claude mcp get pollar` → `Status: ✔ Connected`).

Calls made on 2026-11-26 over MCP (JSON-RPC `initialize` → `tools/list` → `tools/call`). Output below is the server's response, trimmed to the relevant fields; personal account details are left out.

## Server

`initialize` → `{
  "name": "pollar",
  "version": "0.1.0"
}`, `tools/list` → **133 tools** (e.g. `whoami`, `list_applications`, `get_application_wallets`, `list_application_assets`, `check_application_readiness`, `create_api_key`, `update_application_domains`).

## `whoami`

```json
{
  "role": "DEVELOPER",
  "accessibleApplications": [
    "CashDiff"
  ]
}
```

## `list_applications`: the CashDiff app

```json
{
  "id": "cmwxix0p7000n0imv6byfp08p",
  "name": "CashDiff",
  "network": "testnet",
  "chains": [
    "SOLANA"
  ],
  "wallet_provisioning": "AT_LOGIN",
  "wallet_custody_mode": "INTERNAL",
  "funding_starting_balance_sol": "0",
  "allowed_origins": [
    "https://www.cashdiff.com",
    "https://cashdiff.com",
    "https://cashdiff.vercel.app",
    "http://localhost:3000"
  ],
  "allowed_redirect_uris": [
    "https://www.cashdiff.com/app",
    "https://cashdiff.com/app",
    "https://cashdiff.vercel.app/app",
    "http://localhost:3000/app"
  ]
}
```

## `list_application_assets`: CashDiff's devnet USDC, fee-sponsored

```json
{
  "name": "USDC (CashDiff devnet)",
  "enabled": true,
  "sponsor_transfer": true,
  "chain": "SOLANA",
  "code": "USDC",
  "mint": "71bjK78Ev17vVR9v5sBKC4MGGFvLXqCRrhhNAtL7Lf6Y",
  "decimals": 6
}
```

## `check_application_readiness`

```json
{
  "ready": true,
  "completedRequired": 3,
  "totalRequired": 3,
  "steps": [
    {
      "label": "Configure API keys",
      "required": true,
      "done": true,
      "detail": "has a publishable key"
    },
    {
      "label": "Configure allowed domains",
      "required": true,
      "done": true,
      "detail": "4 origin(s)"
    },
    {
      "label": "Configure OAuth redirect URIs",
      "required": false,
      "done": true,
      "detail": "4 redirect URI(s)"
    },
    {
      "label": "Add credits",
      "required": true,
      "done": true,
      "detail": "1000 credits available"
    },
    {
      "label": "Enable trustlines",
      "required": false,
      "done": false,
      "detail": "no trustlines enabled"
    }
  ]
}
```

## `get_application_credits`

```json
{
  "ledger": "testnet",
  "billingModel": "PREPAID",
  "available": "1000"
}
```

## How CashDiff uses it

- **SDK (`@pollar/react`)** in the web app: shoppers sign in with Google/email and get a Solana wallet; CashDiff's agent pays price-drop refunds in USDC straight into it (docs/INTERFACES.md §13).
- **MCP Gateway**: setup and operations from the developer's agent: app config, assets, readiness, wallets and balances.
