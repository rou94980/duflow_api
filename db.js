const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: "localhost",
  user: "peggy",
  password: "0812",
  database: "workflow",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = pool;
