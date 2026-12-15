const asyncHandler = require("../utils/asyncHandler");
const paymentService = require("../services/paymentService");

exports.list = asyncHandler(async (req, res) => res.json(await paymentService.listPayments()));
exports.upsert = asyncHandler(async (req, res) => res.status(201).json(await paymentService.upsertPayment(req.body)));
exports.remove = asyncHandler(async (req, res) => res.json(await paymentService.deletePayment(req.params.id)));
