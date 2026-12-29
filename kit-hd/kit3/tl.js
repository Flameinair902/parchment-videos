// Prints a style's story timeline for voice.py: node tl.js <style> <content.json>
const fs = require('fs'), path = require('path');
const [, , style, inp] = process.argv;
const { makeTL } = require(path.join(__dirname, 'styles', style + '.tl.js'));
const T = makeTL(JSON.parse(fs.readFileSync(inp, 'utf8')));
console.log(JSON.stringify({ D: T.D, anchors: T.anchors }));
