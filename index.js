const express = require("express");
const cookieParser = require("cookie-parser");
// const cors = require("cors");
const { verifyAccessToken } = require("./jwt");
const flowRouter = require("./routes/flowRoute");
const orgRouter = require("./routes/orgRoute");
const user = require("./api/user");

const app = express();
const PORT = 3000;

//app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use("/flows", authMiddleware, flowRouter);
app.use("/org", authMiddleware, orgRouter);

app.post("/login", user.login);
app.post("/refresh", user.refresh);

// 啟動伺服器
app.listen(PORT, () => {
  console.log(`Express API running at http://localhost:${PORT}`);
});

// middleware
function authMiddleware(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer token

  if (!token) return res.status(401).json({ message: "Unauthorized" });

  const payload = verifyAccessToken(token);
  if (!payload) return res.status(401).json({ message: "Unauthorized" });
  req.user = payload;
  next();
}
