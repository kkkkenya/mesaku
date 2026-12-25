import type { Connect, Plugin } from "vite";
import { GET } from "../api/gallery";

const handler: Connect.NextHandleFunction = async (req, res, next) => {
  if (req.url?.split("?")[0] !== "/api/gallery") return next();
  const response = await GET();
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(await response.text());
};

/** Serves /api/gallery from `vite dev` and `vite preview`; on Vercel the api folder does it. */
export const devApi = (): Plugin => ({
  name: "dev-api",
  configureServer: (server) => void server.middlewares.use(handler),
  configurePreviewServer: (server) => void server.middlewares.use(handler),
});
