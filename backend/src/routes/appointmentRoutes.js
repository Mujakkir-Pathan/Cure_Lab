const express = require("express");
const controller = require("../controllers/appointmentController");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();

router.get("/", controller.list);
router.post("/", validate(schemas.appointmentCreate), controller.create);
router.put("/:id", validate(schemas.appointmentUpdate), controller.update);
router.delete("/:id", controller.remove);

module.exports = router;
