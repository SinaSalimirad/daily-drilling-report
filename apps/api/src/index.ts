import { app } from "./app";

app.listen(Number(process.env.API_PORT ?? 3001));
console.log(`API listening on ${app.server?.url}`);
