const express = require("express");
const controller = require("../controllers/settingsController");
const validate = require("../middleware/validate");
const { requireRole } = require("../middleware/auth");
const schemas = require("../utils/schemas");

const router = express.Router();

router.get("/", controller.get);
router.put("/", requireRole("Administrator"), validate(schemas.settingsUpdate), controller.update);
router.post("/reset", requireRole("Administrator"), controller.reset);

module.exports = router;
