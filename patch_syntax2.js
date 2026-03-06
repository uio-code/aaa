const fs = require('fs');
let code = fs.readFileSync('c.html', 'utf8');

// The issue might be that there is an extra '}' or a missing '}' somewhere
// Let's check for extra curly brace near line 1050 (or where handleHit ends)

const match = code.match(/function handleHit[\s\S]*?function damagePlayer/);
if (match) {
    console.log("Found handleHit block length: ", match[0].length);
} else {
    console.log("Could not find block");
}
