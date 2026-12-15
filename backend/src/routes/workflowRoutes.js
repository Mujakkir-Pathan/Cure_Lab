const express = require("express");
const controller = require("../controllers/visitController");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();

router.put("/:visitTestId/sample", validate(schemas.sampleUpdate), controller.upsertSample);
router.put("/:visitTestId/results", validate(schemas.resultsSave), controller.saveResults);
router.post("/:visitTestId/verify", controller.verifyResults);

module.exports = router;
