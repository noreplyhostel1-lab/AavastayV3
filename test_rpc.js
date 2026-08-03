import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);

async function testRPC() {
    const { data, error } = await supabase.rpc('rpc_admin_get_complaints', {
        p_hostel_id: 'h66fc4e6d-dbc8-4110-8c30-82faac14ea92',
        p_view_mode: 'active',
        p_page: 1,
        p_page_size: 10,
        p_search_query: null
    });
    console.log('RPC Admin Complaints:', data, error);
}

testRPC();
