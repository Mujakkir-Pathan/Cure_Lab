const express = require("express");
const controller = require("../controllers/patientController");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();

router.get("/", controller.list);
router.post("/", validate(schemas.patientCreate), controller.create);
router.get("/:id", controller.get);
router.put("/:id", validate(schemas.patientUpdate), controller.update);
router.patch("/:id/toggle", controller.toggle);
router.delete("/:id", controller.remove);

module.exports = router;
