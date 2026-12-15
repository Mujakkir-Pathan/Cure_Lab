const asyncHandler = require("../utils/asyncHandler");
const authService = require("../services/authService");

exports.status = asyncHandler(async (req, res) => {
  res.json(await authService.status());
});

exports.setup = asyncHandler(async (req, res) => {
  res.status(201).json(await authService.setup(req.body));
});

exports.login = asyncHandler(async (req, res) => {
  res.json(await authService.login(req.body));
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  res.json(await authService.forgotPassword(req.body));
});

exports.me = asyncHandler(async (req, res) => {
  res.json(await authService.currentUser(req.user.id));
});
