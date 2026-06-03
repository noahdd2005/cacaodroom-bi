import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Helpt tijdens development om snel te zien dat de .env ontbreekt.
  console.warn(
    '[supabaseClient] VITE_SUPABASE_URL of VITE_SUPABASE_ANON_KEY ontbreekt. ' +
      'Kopieer .env.example naar .env en vul de waarden in.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default supabase;
