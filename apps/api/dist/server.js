"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const env_1 = require("./core/config/env");
const app_1 = require("./app");
const logger_1 = require("./core/utils/logger");
app_1.app.listen(env_1.env.PORT, () => {
    logger_1.logger.info(`Server listening on :${env_1.env.PORT}`, { env: env_1.env.NODE_ENV });
});
