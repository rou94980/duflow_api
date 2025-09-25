const jwt = require("jsonwebtoken");

const ACCESS_SECRET = "cGVnZ3l0ZXN0";
const REFRESH_SECRET = "m394k0CwD9H";
const ACCESS_EXPIRES = "30m";
const REFRESH_EXPIRES = "7d";

function generateAccessToken(user) {
  return jwt.sign(
    {
      id: user.id,
      account: user.account,
      name: user.name,
      companyID: user.companyID,
      deptCode: user.deptCode,
    },
    ACCESS_SECRET,
    {
      expiresIn: ACCESS_EXPIRES,
    }
  );
}

function generateRefreshToken(user) {
  return jwt.sign({ id: user.id }, REFRESH_SECRET, {
    expiresIn: REFRESH_EXPIRES,
  });
}

function verifyAccessToken(token) {
  try {
    return jwt.verify(token, ACCESS_SECRET);
  } catch (err) {
    return null;
  }
}

function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, REFRESH_SECRET);
  } catch (err) {
    return null;
  }
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
