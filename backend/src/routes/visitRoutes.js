const express = require("express");
const controller = require("../controllers/visitController");
const validate = require("../middleware/validate");
const schemas = require("../utils/schemas");

const router = express.Router();

router.get("/", controller.list);
router.post("/", validate(schemas.visitCreate), controller.create);
router.get("/:id", controller.get);
router.delete("/:id", controller.remove);

module.exports = router;
