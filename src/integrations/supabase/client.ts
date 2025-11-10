import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://onqitkhwvsfhqnmynuva.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ucWl0a2h3dnNmaHFubXludXZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI0ODcyMTgsImV4cCI6MjA3ODA2MzIxOH0.IHobbC2_Auwv6gVts_jQtcYJoicGJ8eiNS-qhziItHQ'

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Import the supabase client like this:
// For React:
// import { supabase } from "@/integrations/supabase/client";
// For React Native:
// import { supabase } from "@/src/integrations/supabase/client";
