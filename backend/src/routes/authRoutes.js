const express = require("express");
const controller = require("../controllers/authController");
const validate = require("../middleware/validate");
const { authenticate } = require("../middleware/auth");
const schemas = require("../utils/schemas");

const router = express.Router();

router.get("/status", controller.status);
router.post("/setup", validate(schemas.setup), controller.setup);
router.post("/login", validate(schemas.login), controller.login);
router.post("/forgot-password", validate(schemas.forgotPassword), controller.forgotPassword);
router.get("/me", authenticate, controller.me);

module.exports = router;
