const pool = require("../db");

async function getAllCompanies(req, res) {
  try {
    let sql = `SELECT 
                  id,
                  fullName as name,
                  idno
                FROM companies WHERE enable = 1`;

    const [rows] = await pool.query(sql);

    res.json({
      message: "success",
      data: rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

// 注意！此 api 回應並沒有 parent
async function getAllDepts(req, res) {
  const companyId = parseInt(req.params.companyId);
  if (isNaN(companyId)) return res.status(400).json({ message: "param error" });

  try {
    const [rows] = await pool.query(
      `SELECT d.id, d.code, d.name, d.manager, d.enable, d.parent_id 
      FROM departments AS d 
      JOIN companies AS c ON d.companyID = c.id
      WHERE c.enable = 1 AND d.enable = 1 AND companyId = ?`,
      [companyId]
    );

    const tree = buildDeptTree(rows);

    res.json({ message: "success", data: tree });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

async function getDept(req, res) {
  const companyId = parseInt(req.params.companyId);
  const deptId = parseInt(req.params.deptId);
  if (isNaN(companyId) || isNaN(deptId))
    return res.status(400).json({ message: "param error" });

  try {
    const [rows] = await pool.query(
      `SELECT d.id, d.code, d.name, d.manager, d.enable, d.parent_id 
      FROM departments AS d
      JOIN companies AS c ON d.companyID = c.id
      WHERE c.enable =1 AND d.enable = 1 AND companyId = ?`,
      [companyId]
    );

    const dept = rows.find((d) => d.id === deptId);
    if (!dept) {
      return res.status(404).json({ message: "Department not found" });
    }

    // 組成樹
    const tree = buildDeptTree(rows, deptId);
    //console.log(JSON.stringify(tree, null, 2));

    // 找 parent
    let parent = null;
    if (dept.parent_id) {
      const parentDept = rows.find((d) => d.id === dept.parent_id);
      if (parentDept) {
        parent = {
          id: parentDept.id,
          code: parentDept.code,
          name: parentDept.name,
          manager: parentDept.manager,
        };
      }
    }

    const data = {
      id: dept.id,
      code: dept.code,
      name: dept.name,
      manager: dept.manager,
      enable: dept.enable,
      parent,
      children: tree.children,
    };

    res.json({ message: "success", data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

async function getEmpsOfDept(req, res) {
  try {
    const companyId = parseInt(req.params.companyId);
    const deptId = parseInt(req.params.deptId);
    if (isNaN(companyId) || isNaN(deptId))
      return res.status(400).json({ message: "param error" });

    // 可能有companyId 和 deptId 不符的情況, 待優化
    let sql = `SELECT u.id AS id, u.name AS name, u.account AS account, d.id AS deptId, d.name AS deptName
                FROM users AS u
                JOIN companies AS c ON u.companyID = c.id
                JOIN departments AS d ON u.deptID = d.id  
                WHERE u.enable = 1 AND c.enable = 1 AND d.enable = 1 AND u.companyID = ? AND u.deptID = ?
                `;
    const params = [companyId, deptId];
    const [rows] = await pool.query(sql, params);

    res.json({
      message: "success",
      data: rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

async function getEmpInfo(req, res) {
  try {
    const companyId = parseInt(req.params.companyId);
    const empId = parseInt(req.params.empId);
    if (isNaN(companyId) || isNaN(empId))
      return res.status(400).json({ message: "param error" });

    let sql = `SELECT u.id AS id, u.name AS name, u.account AS account, u.deptID AS deptId, d.name AS deptName
                FROM users AS u
                JOIN companies AS c ON u.companyID = c.id
                JOIN departments AS d ON u.deptID = d.id
                WHERE u.enable = 1 AND c.enable = 1 AND d.enable = 1 AND u.companyID = ? AND u.id = ? 
                `;
    const params = [companyId, empId];
    const [rows] = await pool.query(sql, params);

    res.json({
      message: "success",
      data: rows[0],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

// 將 list 轉成樹狀
function buildDeptTree(flatList, rootId = null) {
  const map = new Map();
  flatList.forEach((dept) => map.set(dept.id, { ...dept, children: [] }));

  // 建立 parent/children 關係
  flatList.forEach((dept) => {
    const node = map.get(dept.id);
    if (dept.parent_id != null && map.has(dept.parent_id)) {
      map.get(dept.parent_id).children.push(node);
    }
  });

  // 如果有指定 rootId，直接回傳物件
  if (rootId !== null) {
    return map.get(rootId) || null;
  }

  // 沒指定 rootId，回傳所有自然根節點陣列
  return flatList
    .filter((dept) => dept.parent_id == null)
    .map((dept) => map.get(dept.id));
}

module.exports = {
  getAllCompanies,
  getAllDepts,
  getDept,
  getEmpsOfDept,
  getEmpInfo,
};
