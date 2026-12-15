const asyncHandler = require("../utils/asyncHandler");
const settingsService = require("../services/settingsService");

exports.get = asyncHandler(async (req, res) => res.json(await settingsService.getSettings()));
exports.update = asyncHandler(async (req, res) => res.json(await settingsService.updateSettings(req.body)));
exports.reset = asyncHandler(async (req, res) => {
  await settingsService.resetAllData();
  res.json({ message: "All application data has been reset" });
});
