const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body,
    params: req.params,
    query: req.query,
  });

  if (!result.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid input",
        details: result.error.issues.map((i) => ({
          field: i.path.slice(1).join("."),
          message: i.message,
        })),
      },
    });
  }

  req.body = result.data.body; // cleaned and trimmed data
  next();
};

module.exports = validate;