const express = require("express");
const controller = require("../controllers/userController");
const validate = require("../middleware/validate");
const { requireRole } = require("../middleware/auth");
const schemas = require("../utils/schemas");

const router = express.Router();

router.use(requireRole("Administrator"));
router.get("/", controller.list);
router.post("/", validate(schemas.userCreate), controller.create);
router.put("/:id", validate(schemas.userUpdate), controller.update);
router.patch("/:id/toggle", controller.toggle);
router.delete("/:id", controller.remove);

module.exports = router;
