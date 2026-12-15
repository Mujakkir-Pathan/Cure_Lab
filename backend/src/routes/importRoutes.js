const express = require("express");
const controller = require("../controllers/importController");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();
router.post("/:type", validate(schemas.importPayload), controller.importData);

module.exports = router;
