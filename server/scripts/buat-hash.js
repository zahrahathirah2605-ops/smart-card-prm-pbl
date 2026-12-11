const bcrypt = require('bcryptjs');

const password = process.argv[2];
if (!password) {
  console.error('Penggunaan: node scripts/buat-hash.js <kata-sandi>');
  process.exit(1);
}

const salt = bcrypt.genSaltSync(10);
const hash = bcrypt.hashSync(password, salt);
console.log(hash);
