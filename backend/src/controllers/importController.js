const asyncHandler = require("../utils/asyncHandler");
const importService = require("../services/importService");

exports.importData = asyncHandler(async (req, res) => {
  res.json(await importService.importRecords(req.params.type, req.body.records));
});
