import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_PUBLIC_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

let seeded = false;

export async function seedDemoDataIfNeeded() {
  if (seeded) return;
  try {
    await supabase.functions.invoke('seed-demo-data');
    seeded = true;
  } catch (err) {
    console.error('Seed check failed:', err);
  }
}