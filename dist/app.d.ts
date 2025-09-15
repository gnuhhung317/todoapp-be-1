import express from 'express';
declare class App {
    app: express.Application;
    private port;
    constructor();
    private validateEnvironment;
    private initializeMiddlewares;
    private initializeRoutes;
    private initializeErrorHandling;
    initialize(): Promise<void>;
    private initializeDefaultData;
    listen(): void;
    getApp(): express.Application;
}
export default App;
//# sourceMappingURL=app.d.ts.map