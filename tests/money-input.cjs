const assert = require('node:assert/strict');
const { amountWords } = require('../js/money-input.js');
for (const [n, lang, words] of [
  ['', 'vi', ''], ['-1','en',''], [0,'vi','Không đồng'],
  [101,'vi','Một trăm lẻ một đồng'],
  [30214025,'vi','Ba mươi triệu hai trăm mười bốn nghìn không trăm hai mươi lăm đồng'],
  [21000000004,'vi','Hai mươi mốt tỷ không trăm lẻ bốn đồng'],
  [1000000024,'en','One billion twenty-four Vietnamese dong'],
  [1000000081,'fr','Un milliard quatre-vingt-un dôngs'],
  [71080,'fr','Soixante et onze mille quatre-vingts dôngs'],
  [2000001021,'de','Zwei Milliarden eintausendeinundzwanzig Dong'],
  [999999999999,'vi','Chín trăm chín mươi chín tỷ chín trăm chín mươi chín triệu chín trăm chín mươi chín nghìn chín trăm chín mươi chín đồng'],
]) assert.equal(amountWords(n, lang), words);
