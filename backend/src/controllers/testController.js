const asyncHandler = require("../utils/asyncHandler");
const testService = require("../services/testService");

exports.list = asyncHandler(async (req, res) => res.json(await testService.listTests()));
exports.get = asyncHandler(async (req, res) => res.json(await testService.getTest(req.params.id)));
exports.create = asyncHandler(async (req, res) => res.status(201).json(await testService.createTest(req.body)));
exports.update = asyncHandler(async (req, res) => res.json(await testService.updateTest(req.params.id, req.body)));
exports.toggle = asyncHandler(async (req, res) => res.json(await testService.toggleTest(req.params.id)));
exports.remove = asyncHandler(async (req, res) => res.json(await testService.deleteTest(req.params.id)));
exports.addParameter = asyncHandler(async (req, res) => res.status(201).json(await testService.addParameter(req.params.id, req.body)));
exports.updateParameter = asyncHandler(async (req, res) => res.json(await testService.updateParameter(req.params.parameterId, req.body)));
exports.deleteParameter = asyncHandler(async (req, res) => res.json(await testService.deleteParameter(req.params.parameterId)));
