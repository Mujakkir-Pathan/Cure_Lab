const asyncHandler = require("../utils/asyncHandler");
const visitService = require("../services/visitService");

exports.list = asyncHandler(async (req, res) => res.json(await visitService.listVisits()));
exports.get = asyncHandler(async (req, res) => res.json(await visitService.getVisit(req.params.id)));
exports.create = asyncHandler(async (req, res) => res.status(201).json(await visitService.createVisit(req.body)));
exports.remove = asyncHandler(async (req, res) => res.json(await visitService.deleteVisit(req.params.id)));
exports.upsertSample = asyncHandler(async (req, res) => res.json(await visitService.upsertSample(req.params.visitTestId, req.body)));
exports.saveResults = asyncHandler(async (req, res) => res.json(await visitService.saveResults(req.params.visitTestId, req.body.results)));
exports.verifyResults = asyncHandler(async (req, res) => res.json(await visitService.verifyResults(req.params.visitTestId)));
