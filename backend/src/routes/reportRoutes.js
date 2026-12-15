const express = require("express");
const controller = require("../controllers/reportController");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();

router.get("/", controller.list);
router.post("/", validate(schemas.reportGenerate), controller.generate);
router.get("/:id", controller.get);
router.delete("/:id", controller.remove);

module.exports = router;
