const router = require("express").Router();
const ctrl = require("../controllers/auth.controller");
const validate = require("../middleware/validation");
const { authenticate } = require("../middleware/auth");
const { registerSchema, loginSchema } = require("../validators/auth.schema");

router.post("/register", validate(registerSchema), ctrl.register);
router.post("/login", validate(loginSchema), ctrl.login);
router.post("/refresh", ctrl.refresh);
router.post("/logout", ctrl.logout);
router.get("/me", authenticate, ctrl.me);

module.exports = router;