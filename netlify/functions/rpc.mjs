// Read-only Solana Mainnet JSON-RPC relay for SolPulse v3.0.
// Strips browser Origin headers (which cause HTTP 403 on official Solana RPC nodes)
// and rotates cleanly across healthy mainnet endpoints.

const ALLOWED_METHODS = new Set([
  "getBalance",
  "getSlot",
  "getHealth",
  "getSignaturesForAddress",
  "getTransaction",
  "getTokenAccountsByOwner",
  "getRecentPrioritizationFees",
  "getAccountInfo",
  "getTokenSupply",
  "getMultipleAccounts",
]);

const UPSTREAMS = [
  "https://api.mainnet-beta.solana.com",
  "https://api.mainnet.solana.com",
  "https://solana-rpc.publicnode.com",
];

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json",
};

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: CORS_HEADERS });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), { status: 400, headers: CORS_HEADERS });
  }

  const calls = Array.isArray(body) ? body : [body];
  if (!calls.length || calls.length > 8) {
    return new Response(JSON.stringify({ error: "Batch must be 1-8 calls" }), { status: 400, headers: CORS_HEADERS });
  }
  for (const call of calls) {
    if (!call || typeof call.method !== "string" || !ALLOWED_METHODS.has(call.method)) {
      return new Response(
        JSON.stringify({ error: `Method not allowed: ${call?.method || "unknown"}` }),
        { status: 403, headers: CORS_HEADERS },
      );
    }
  }

  const payload = JSON.stringify(body);
  let lastError = "All upstream RPCs failed";

  for (const upstream of UPSTREAMS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(upstream, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!res.ok) {
        lastError = `${upstream} -> HTTP ${res.status}`;
        continue;
      }
      const data = await res.text();
      return new Response(data, {
        status: 200,
        headers: { ...CORS_HEADERS, "X-SolPulse-Upstream": new URL(upstream).host },
      });
    } catch (err) {
      lastError = `${upstream} -> ${err?.message || "fetch error"}`;
    }
  }

  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32099, message: lastError }, id: null }), {
    status: 502,
    headers: CORS_HEADERS,
  });
};

export const config = {
  path: "/api/rpc",
  method: ["POST", "OPTIONS"],
};
