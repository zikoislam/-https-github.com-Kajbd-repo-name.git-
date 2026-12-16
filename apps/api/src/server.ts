import { env } from "./core/config/env";
import { app } from "./app";
import { logger } from "./core/utils/logger";

app.listen(env.PORT, () => {
  logger.info(`Server listening on :${env.PORT}`, { env: env.NODE_ENV });
});
