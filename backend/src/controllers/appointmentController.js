const asyncHandler = require("../utils/asyncHandler");
const appointmentService = require("../services/appointmentService");

exports.list = asyncHandler(async (req, res) => res.json(await appointmentService.listAppointments()));
exports.create = asyncHandler(async (req, res) => res.status(201).json(await appointmentService.createAppointment(req.body)));
exports.update = asyncHandler(async (req, res) => res.json(await appointmentService.updateAppointment(req.params.id, req.body)));
exports.remove = asyncHandler(async (req, res) => res.json(await appointmentService.deleteAppointment(req.params.id)));
