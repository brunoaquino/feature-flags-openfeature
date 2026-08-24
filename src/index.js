import { fileURLToPath } from "node:url";
import { OpenFeature } from "@openfeature/server-sdk";
import { defaultFlagsPath } from "./flags.js";
import { listen } from "./http.js";
import { FileFlagProvider } from "./providers/file-provider.js";
import { createServer } from "./server.js";

const flagsPath = process.env.FLAGS_PATH ?? defaultFlagsPath();
await OpenFeature.setProviderAndWait(FileFlagProvider.fromFile(flagsPath));
const client = OpenFeature.getClient();
const server = createServer({ client });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const { origin } = await listen(server, port);
  console.log(`checkout ${origin} flags=${flagsPath}`);
}

export { server };
