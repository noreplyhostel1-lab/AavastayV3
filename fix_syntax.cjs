const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'src', 'modules', 'admin', 'pages', 'AdminRentAgreement.jsx');
let content = fs.readFileSync(file, 'utf8');

// The issue is around line 716. Let's find the closing brace of the if (sameHostelOverlap) block.
// We have:
//                         } else {
//                             console.error('Amendment failed:', error || data?.error);
//                         }
//                         console.log('...

content = content.replace(
    /\} else \{\s*console\.error\('Amendment failed:', error \|\| data\?\.error\);\s*\}\s*console\.log\([^]*?Sending standard assignment RPC with payload:/m,
    `} else {
                            console.error('Amendment failed:', error || data?.error);
                        }
                    } else {
                        console.log('?? Sending standard assignment RPC with payload:'`
);

fs.writeFileSync(file, content, 'utf8');
console.log("Fixed.");
