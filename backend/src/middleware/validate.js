const HttpError = require("../utils/httpError");

function validate(schema, source = "body") {
  return function validateRequest(req, res, next) {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(
        new HttpError(
          422,
          "Validation failed",
          result.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        ),
      );
    }
    req[source] = result.data;
    return next();
  };
}

module.exports = validate;
