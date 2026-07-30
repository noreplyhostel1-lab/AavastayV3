const fs = require('fs');
const path = require('path');

const file58 = path.join(__dirname, 'supabase', '58_early_checkout_rent_agreement_expiry.sql');
const file73 = path.join(__dirname, 'supabase', '73_fix_checkout_ledger.sql');

let content58 = fs.readFileSync(file58, 'utf8');
let content73 = fs.readFileSync(file73, 'utf8');

// Extract function body from 73
const regex = /CREATE OR REPLACE FUNCTION public\.rpc_checkout_tenant_stay[\s\S]*?\$\$;/i;
const match73 = content73.match(regex);
if (!match73) {
    console.error("Function not found in 73");
    process.exit(1);
}

const match58 = content58.match(regex);
if (match58) {
    content58 = content58.replace(match58[0], match73[0]);
    fs.writeFileSync(file58, content58);
    console.log("Successfully replaced in 58_early_checkout_rent_agreement_expiry.sql");
} else {
    console.error("Function not found in 58");
}
