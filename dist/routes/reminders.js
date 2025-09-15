"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
/**
 * GET /api/v1/reminders
 * Get all reminders (placeholder)
 */
router.get('/', async (req, res, next) => {
    try {
        res.json({ data: [] });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=reminders.js.map