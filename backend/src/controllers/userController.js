const asyncHandler = require("../utils/asyncHandler");
const userService = require("../services/userService");

exports.list = asyncHandler(async (req, res) => res.json(await userService.listUsers()));
exports.create = asyncHandler(async (req, res) => res.status(201).json(await userService.createUser(req.body)));
exports.update = asyncHandler(async (req, res) => res.json(await userService.updateUser(req.params.id, req.body)));
exports.toggle = asyncHandler(async (req, res) => res.json(await userService.toggleUser(req.params.id)));
exports.remove = asyncHandler(async (req, res) => res.json(await userService.deleteUser(req.params.id)));
