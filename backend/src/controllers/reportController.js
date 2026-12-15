const asyncHandler = require("../utils/asyncHandler");
const reportService = require("../services/reportService");

exports.list = asyncHandler(async (req, res) => res.json(await reportService.listReports()));
exports.get = asyncHandler(async (req, res) => res.json(await reportService.getReport(req.params.id)));
exports.generate = asyncHandler(async (req, res) => res.status(201).json(await reportService.generateReport(req.body.visitTestId)));
exports.remove = asyncHandler(async (req, res) => res.json(await reportService.deleteReport(req.params.id)));
