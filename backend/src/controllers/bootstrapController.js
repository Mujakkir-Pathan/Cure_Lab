const asyncHandler = require("../utils/asyncHandler");
const bootstrapService = require("../services/bootstrapService");

exports.get = asyncHandler(async (req, res) => {
  res.json(await bootstrapService.getBootstrapData());
});
