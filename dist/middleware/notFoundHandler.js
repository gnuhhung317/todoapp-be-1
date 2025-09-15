"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFoundHandler = notFoundHandler;
function notFoundHandler(req, res) {
    res.status(404).json({
        error: 'Not Found',
        code: 'NOT_FOUND',
        message: `Route ${req.method} ${req.path} not found`,
        path: req.path,
        method: req.method
    });
}
//# sourceMappingURL=notFoundHandler.js.map