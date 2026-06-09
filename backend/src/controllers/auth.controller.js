const bcrypt = require("bcrypt");
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } =
  require("../utils/jwt");

// Dummy DB function (replace with real pg query later)
const users = [
  {
    user_id: 1,
    username: "admin",
    password_hash: bcrypt.hashSync("admin123", 10),
    role_id: 1,
    role_name: "RB_ADMIN",
    role_level: "RB",
    org_id: 1,
  },
];

// LOGIN
const login = async (req, res) => {
  const { username, password } = req.body;

  const user = users.find((u) => u.username === username);
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ message: "Invalid credentials" });

  const payload = {
    userId: user.user_id,
    username: user.username,
    roleId: user.role_id,
    roleName: user.role_name,
    roleLevel: user.role_level,
    orgId: user.org_id,
  };

  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: false,
    sameSite: "strict",
  });

  res.json({ accessToken });
};

// REFRESH TOKEN
const refresh = (req, res) => {
  const token = req.cookies.refreshToken;

  if (!token)
    return res.status(401).json({ message: "No refresh token found" });

  try {
    const decoded = verifyRefreshToken(token);

    const accessToken = generateAccessToken(decoded);

    res.json({ accessToken });
  } catch (err) {
    return res.status(403).json({ message: "Invalid refresh token" });
  }
};

// LOGOUT
const logout = (req, res) => {
  res.clearCookie("refreshToken");
  res.json({ message: "Logged out successfully" });
};

module.exports = { login, refresh, logout };