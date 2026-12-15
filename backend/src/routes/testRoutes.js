const express = require("express");
const controller = require("../controllers/testController");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();

router.get("/", controller.list);
router.post("/", validate(schemas.testCreate), controller.create);
router.get("/:id", controller.get);
router.put("/:id", validate(schemas.testUpdate), controller.update);
router.patch("/:id/toggle", controller.toggle);
router.delete("/:id", controller.remove);
router.post("/:id/parameters", validate(schemas.parameterCreate), controller.addParameter);
router.put("/:id/parameters/:parameterId", validate(schemas.parameterUpdate), controller.updateParameter);
router.delete("/:id/parameters/:parameterId", controller.deleteParameter);

module.exports = router;
