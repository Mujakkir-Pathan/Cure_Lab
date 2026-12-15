const express = require("express");
const controller = require("../controllers/sampleController");

const router = express.Router();
router.delete("/:id", controller.remove);

module.exports = router;
