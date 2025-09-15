"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)();
/**
 * GET /api/v1/preferences
 * Get user preferences (placeholder)
 */
router.get('/', async (req, res, next) => {
    try {
        const defaultPreferences = {
            theme: 'light',
            defaultPriority: 1,
            notificationsEnabled: true,
            defaultProject: null,
            autoCompleteSubtasks: false,
            showCompletedTasks: false
        };
        res.json({ data: defaultPreferences });
    }
    catch (error) {
        next(error);
    }
});
exports.default = router;
//# sourceMappingURL=preferences.js.map