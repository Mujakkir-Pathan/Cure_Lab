const express = require("express");
const controller = require("../controllers/paymentController");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();

router.get("/", controller.list);
router.post("/", validate(schemas.paymentUpsert), controller.upsert);
router.delete("/:id", controller.remove);

module.exports = router;
