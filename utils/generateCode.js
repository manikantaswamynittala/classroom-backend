const crypto = require('crypto');

const generateClassCode = () => {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
};

module.exports = generateClassCode;