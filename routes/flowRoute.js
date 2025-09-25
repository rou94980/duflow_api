const express = require("express");
const router = express.Router();
const flow = require("../api/flow");

router.get("/", flow.getAllFlows);
router.get("/:id", flow.getFlow);
router.post("/", flow.createFlow);
router.patch("/:id/disable", flow.disableFlow);
router.patch("/:id/enable", flow.enableFlow);
router.patch("/:id/save", flow.saveFlow);
router.patch("/:id/startEdit", flow.startEditFlow);
router.patch("/:id/endEdit", flow.endEditFlow);

module.exports = router;
