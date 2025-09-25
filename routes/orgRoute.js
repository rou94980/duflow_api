const express = require("express");
const router = express.Router();
const org = require("../api/org");

// 公司
router.get("/companies", org.getAllCompanies); // 全部公司

// 部門
// 特定公司下所有部門
router.get("/companies/:companyId/departments", org.getAllDepts);
// 特定公司下特定部門資訊
router.get("/companies/:companyId/departments/:deptId", org.getDept);

// 員工
// 特定公司特定部門下的員工
router.get(
  "/companies/:companyId/departments/:deptId/employees",
  org.getEmpsOfDept
);
// 特定公司特定員工資訊
router.get("/companies/:companyId/employees/:empId", org.getEmpInfo);

module.exports = router;
