// Supabase client for MythOS.
//
// `react-native-url-polyfill/auto` must be imported before `@supabase/supabase-js`
// so that the `URL` / `URLSearchParams` globals exist in the React Native runtime.
import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // Surfaced early and loudly so a missing/typo'd .env is obvious during the
  // stack-proving phase rather than failing deep inside a network call.
  console.warn(
    '[supabase] Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. ' +
      'Copy .env.example to .env and fill in your project values.'
  );
}

export const supabase = createClient(supabaseUrl ?? '', supabaseAnonKey ?? '', {
  auth: {
    // This test app has no login flow; it calls an Edge Function with the anon
    // key. Disabling session persistence avoids pulling in AsyncStorage.
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});
