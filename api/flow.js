const pool = require("../db");

async function getAllFlows(req, res) {
  try {
    const companyId = req.query.companyId ?? null;
    const flowName = req.query.flowName ?? null;
    const status = req.query.status ?? null;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const pageNo = parseInt(req.query.pageNo) || 1;

    let sql = `SELECT 
                  f.id,
                  f.name,
                  f.companyID AS 'companyid',
                  f.updateUser AS 'owner',
                  f.status,
                  f.updateTime,
                  c.fullName AS 'companyName' 
                FROM flows AS f
                JOIN companies AS c ON f.companyID = c.id`;
    let where = " WHERE 1=1";
    const params = new Array();

    if (companyId !== null) {
      where += " AND f.companyID = ?";
      params.push(companyId);
    }
    if (flowName !== null) {
      where += " AND f.name LIKE ?";
      params.push(`%${flowName}%`);
    }
    if (status !== null) {
      where += " AND f.status = ?";
      params.push(status);
    }

    // 分頁計算
    let offset = (pageNo - 1) * pageSize;
    sql += where;
    sql += " LIMIT ? OFFSET ?";
    params.push(pageSize, offset);

    const [rows] = await pool.query(sql, params);

    // 取得總頁數
    let countSql = "SELECT COUNT(*) as total FROM flows AS f" + where;
    const [countRows] = await pool.query(
      countSql,
      params.slice(0, params.length - 2)
    );
    const totalCount = countRows[0].total;

    res.json({
      message: "success",
      totalCount,
      pageCount: Math.ceil(totalCount / pageSize),
      data: rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

async function getFlow(req, res) {
  try {
    const flowId = parseInt(req.params.id);
    if (isNaN(flowId)) return res.status(400).json({ message: "param error" });

    let sql = `SELECT 
                  f.id,
                  f.name,
                  f.companyID AS 'companyId',
                  f.updateUser AS 'owner',
                  f.status,
                  f.updateTime,
                  f.flow,
                  f.flowView,
                  c.fullName AS 'companyName' 
                FROM flows AS f
                JOIN companies AS c ON f.companyID = c.id
                WHERE f.id = ?
                `;
    const params = [flowId];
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

async function createFlow(req, res) {
  try {
    const { companyId, flowName, flowView, flow = null } = req.body;

    if (companyId == null || flowName == null || flowView == null)
      return res.status(400).json({ message: "param error" });

    const columns = ["status", "companyID", "name"];
    const params = [-1, companyId, flowName];

    const flowViewJsonStr = safeStringify(flowView);
    if (flowViewJsonStr === null) return res.status(400).json({ message: err });
    columns.push("flowView");
    params.push(flowViewJsonStr);

    if (flow !== null) {
      const flowJsonStr = safeStringify(flow);
      if (flowJsonStr === null) return res.status(400).json({ message: err });
      columns.push("flow");
      params.push(flowJsonStr);
    }

    const placeholders = columns.map(() => "?").join(", ");
    const sql = `INSERT INTO flows (${columns.join(
      ", "
    )}) VALUES (${placeholders})`;
    const [result] = await pool.query(sql, params);
    res.json({
      message: "success",
      data: { id: result.insertId },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to create the flow" });
  }
}

async function enableFlow(req, res) {
  try {
    const flowId = parseInt(req.params.id);
    const { flow, flowName = null, flowView = null } = req.body;

    const userId = req.user.id;
    if (isNaN(flowId) || flow == null)
      return res.status(400).json({ message: "param error" });

    const editStatus = await checkFlowEditStatus(flowId, userId);
    if (!editStatus.allow)
      return res.status(editStatus.code).json({
        message: editStatus.message,
      });

    const columns = ["updateTime", "status"];
    const params = [new Date(), 1];

    const flowJsonStr = safeStringify(flow);
    if (flowJsonStr === null) return res.status(400).json({ message: err });
    columns.push("flow");
    params.push(flowJsonStr);

    if (flowName !== null) {
      columns.push("name");
      params.push(flowName);
    }
    if (flowView !== null) {
      const flowViewJsonStr = safeStringify(flowView);
      if (flowViewJsonStr === null)
        return res.status(400).json({ message: err });
      columns.push("flowView");
      params.push(flowViewJsonStr);
    }

    let sql = `UPDATE flows SET ${columns
      .map((col) => `${col} = ?`)
      .join(", ")} WHERE id = ?`;
    params.push(flowId);

    const [result] = await pool.query(sql, params);
    if (result.affectedRows === 0) {
      return res.status(500).json({ message: "Failed to enable the flow" });
    }

    res.json({
      message: "success",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

async function disableFlow(req, res) {
  try {
    const flowId = parseInt(req.params.id);
    if (isNaN(flowId)) return res.status(400).json({ message: "param error" });

    let sql = `UPDATE flows SET updateTime = ?, status = 0 WHERE id = ?`;
    const params = [new Date(), flowId];
    const [result] = await pool.query(sql, params);
    if (result.affectedRows === 0) {
      return res.status(500).json({ message: "Failed to disable the flow" });
    }

    res.json({
      message: "success",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

async function saveFlow(req, res) {
  try {
    const flowId = parseInt(req.params.id);
    const userId = req.user.id;
    const { flowName = null, flowView = null } = req.body;
    if (isNaN(flowId)) return res.status(400).json({ message: "param error" });

    const editStatus = await checkFlowEditStatus(flowId, userId);
    if (!editStatus.allow)
      return res.status(editStatus.code).json({
        message: editStatus.message,
      });

    const columns = ["updateTime"];
    const params = [new Date()];

    if (flowName !== null) {
      columns.push("name");
      params.push(flowName);
    }
    if (flowView !== null) {
      const flowViewJsonStr = safeStringify(flowView);
      if (flowViewJsonStr === null)
        return res.status(400).json({ message: err });
      columns.push("flowView");
      params.push(flowViewJsonStr);
    }

    let sql = `UPDATE flows SET ${columns
      .map((col) => `${col} = ?`)
      .join(", ")} WHERE id = ?`;
    params.push(flowId);

    const [result] = await pool.query(sql, params);
    if (result.affectedRows === 0) {
      return res.status(500).json({ message: "Failed to save the flow" });
    }

    res.json({
      message: "success",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

async function startEditFlow(req, res) {
  try {
    const flowId = parseInt(req.params.id);
    const userId = req.user.id;
    const now = new Date();
    if (isNaN(flowId)) return res.status(400).json({ message: "param error" });

    const editStatus = await checkFlowEditStatus(flowId, userId);
    if (!editStatus.allow)
      return res.status(editStatus.code).json({
        message: editStatus.message,
      });

    let sql = `UPDATE flows SET lastEdit = ?, lastEditId = ? WHERE id = ?`;
    let params = [now, userId, flowId];
    const [result] = await pool.query(sql, params);

    if (result.affectedRows === 0) {
      return res.status(500).json({ message: "Failed to start flow editing" });
    }

    res.json({
      message: "success",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

async function endEditFlow(req, res) {
  try {
    const flowId = parseInt(req.params.id);
    const userId = req.user.id;
    if (isNaN(flowId)) return res.status(400).json({ message: "param error" });

    const editStatus = await checkFlowEditStatus(flowId, userId);
    if (!editStatus.allow)
      return res.status(editStatus.code).json({
        message: editStatus.message,
      });

    let checksql = `SELECT id FROM flows WHERE id = ? AND (lastEdit IS NULL OR lastEdit) = ? `;
    let checkparams = [flowId, userId];
    const [rows] = await pool.query(checksql, checkparams);
    if (rows.length <= 0) {
      return { allow: false, code: 423, message: "流程正在被他人編輯" };
    }

    let sql = `UPDATE flows SET lastEdit = ?, lastEditId = ? WHERE id = ? `;
    let params = [null, null, flowId];
    const [result] = await pool.query(sql, params);

    if (result.affectedRows === 0) {
      return res.status(500).json({ message: "Failed to end flow editing" });
    }

    res.json({
      message: "success",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "api failed" });
  }
}

// tools
// return true: 允許編輯, false: 不允許編輯 錯誤原因
async function checkFlowEditStatus(flowId, userId) {
  let sql = `SELECT lastEdit, lastEditId, status FROM flows WHERE id = ? `;
  let params = [flowId];
  const [rows] = await pool.query(sql, params);
  if (rows.length <= 0) {
    return { allow: false, code: 404, message: "流程不存在" };
  }

  const flow = rows[0];

  // 非草稿狀態 (-1 代表草稿)
  if (flow.status !== -1) {
    return { allow: false, code: 403, message: "非草稿狀態禁止編輯" };
  }

  // 流程鎖定檢查：最後編輯者非自己，且最後編輯時間 <= 10 分鐘
  if (
    flow.lastEdit != null &&
    flow.lastEditId != null &&
    flow.lastEditId !== userId
  ) {
    const lastEditTime = new Date(flow.lastEdit).getTime();
    const now = Date.now();
    if (Math.abs(now - lastEditTime) <= 10 * 60 * 1000) {
      // 10 分鐘
      return {
        allow: false,
        code: 423,
        message: `流程正在被 使用者編號： ${flow.lastEditId} 編輯`,
      };
    }
  }

  return { allow: true, code: 200, message: "允許編輯" };
}

function safeStringify(obj) {
  try {
    return JSON.stringify(obj);
  } catch {
    return null;
  }
}

module.exports = {
  getAllFlows,
  getFlow,
  createFlow,
  disableFlow,
  enableFlow,
  saveFlow,
  startEditFlow,
  endEditFlow,
};
