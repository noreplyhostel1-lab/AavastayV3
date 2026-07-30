const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'modules', 'admin', 'pages', 'AdminRentAgreement.jsx');
let content = fs.readFileSync(file, 'utf8');

const target = `                        } else {
                            console.error('Amendment failed:', error || data?.error);
                        }
                        console.log('dYs? Sending standard assignment RPC with payload:', {`;

const replace = `                        } else {
                            console.error('Amendment failed:', error || data?.error);
                        }
                    } else {
                        console.log('?? Sending standard assignment RPC with payload:', {`;

if (content.includes(target)) {
    content = content.replace(target, replace);
    fs.writeFileSync(file, content, 'utf8');
    console.log("Successfully fixed braces");
} else {
    console.error("Target not found!");
}
