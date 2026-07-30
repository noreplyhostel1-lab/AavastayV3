const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });
const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);
(async () => {
    const { data, error } = await supabase.from('tenant_rent_agreements').select('*').eq('aava_id', 'LS87B0');
    console.log(JSON.stringify(data, null, 2));
})();
