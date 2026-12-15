const asyncHandler = require("../utils/asyncHandler");
const visitService = require("../services/visitService");

exports.remove = asyncHandler(async (req, res) => {
  res.json(await visitService.deleteSample(req.params.id));
});
