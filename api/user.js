const pool = require("../db");
const bcrypt = require("bcryptjs");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../jwt");

async function login(req, res) {
  try {
    const { ac, password } = req.body;
    if (!ac || !password)
      return res.status(400).json({ message: "Ac & password required" });

    const [rows] = await pool.query(
      "SELECT * FROM users WHERE account = ? AND enable = 1",
      [ac]
    );

    if (rows.length === 0)
      return res.status(401).json({ message: "User not found" });

    const user = rows[0];

    // 密碼驗證
    const passwordIsValid = bcrypt.compareSync(password, user.password);
    if (!passwordIsValid)
      return res.status(401).json({ message: "Invalid password" });

    // 產生 JWT
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // HttpOnly Cookie 設定 Refresh Token
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: false, // true
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 天
    });

    res.json({
      message: "success",
      data: { token: accessToken },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

async function refresh(req, res) {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).json({ message: "No refresh token" });

  try {
    // 驗證 Refresh Token
    const payload = verifyRefreshToken(token);
    if (!payload) return res.status(401).json({ message: "Unauthorized" });

    // 驗證帳號存在且有效
    const [user] = await pool.query(
      "SELECT * FROM users WHERE id = ? AND enable = 1",
      [payload.id]
    );
    if (!user) return res.status(401).json({ message: "User not found" });

    // 產生新的 Access Tokens
    const newAccessToken = generateAccessToken(user);
    res.json({
      message: "success",
      data: { token: newAccessToken },
    });
  } catch (err) {
    return res.status(401).json({ message: "Invalid refresh token" });
  }
}

module.exports = {
  login,
  refresh,
};
