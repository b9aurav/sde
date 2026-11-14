import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Polyfill WebSocket for Node.js < 22 environments where native WebSocket is not enabled
if (typeof window === "undefined") {
  try {
    if (!globalThis.WebSocket) {
      const ws = require("ws");
      globalThis.WebSocket = ws;
    }
  } catch (e) {
    // ignore
  }
}

export const isSupabaseConfigured = (): boolean => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
    key &&
    url !== "https://your-project.supabase.co" &&
    key !== "your-anon-key-here"
  );
};

let clientInstance: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  if (!clientInstance) {
    try {
      clientInstance = createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
    } catch (err) {
      console.error("Failed to initialize Supabase client:", err);
      return null;
    }
  }
  return clientInstance;
};
