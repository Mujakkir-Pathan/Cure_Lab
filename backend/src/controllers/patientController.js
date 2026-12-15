const asyncHandler = require("../utils/asyncHandler");
const patientService = require("../services/patientService");

exports.list = asyncHandler(async (req, res) => res.json(await patientService.listPatients()));
exports.get = asyncHandler(async (req, res) => res.json(await patientService.getPatient(req.params.id)));
exports.create = asyncHandler(async (req, res) => res.status(201).json(await patientService.createPatient(req.body)));
exports.update = asyncHandler(async (req, res) => res.json(await patientService.updatePatient(req.params.id, req.body)));
exports.toggle = asyncHandler(async (req, res) => res.json(await patientService.togglePatient(req.params.id)));
exports.remove = asyncHandler(async (req, res) => res.json(await patientService.deletePatient(req.params.id)));
