import { app } from "./app";
import { env } from "./config/env.config";

app.listen(env.PORT);
console.log(`🦊 Server is running on ${app.server?.url}`);
