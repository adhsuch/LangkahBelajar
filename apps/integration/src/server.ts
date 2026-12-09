import { createRuntimeApp, log } from "./runtime";

const { app, env, partnerNames } = createRuntimeApp();
app.listen(env.PORT, env.HOST, () => log("server_started", { port: env.PORT, partners: partnerNames }));
