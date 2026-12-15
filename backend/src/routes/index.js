const express = require("express");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.use("/auth", require("./authRoutes"));
router.use("/bootstrap", authenticate, require("./bootstrapRoutes"));
router.use("/patients", authenticate, require("./patientRoutes"));
router.use("/tests", authenticate, require("./testRoutes"));
router.use("/appointments", authenticate, require("./appointmentRoutes"));
router.use("/visits", authenticate, require("./visitRoutes"));
router.use("/visit-tests", authenticate, require("./workflowRoutes"));
router.use("/samples", authenticate, require("./sampleRoutes"));
router.use("/reports", authenticate, require("./reportRoutes"));
router.use("/payments", authenticate, require("./paymentRoutes"));
router.use("/settings", authenticate, require("./settingsRoutes"));
router.use("/users", authenticate, require("./userRoutes"));
router.use("/import", authenticate, require("./importRoutes"));

module.exports = router;
