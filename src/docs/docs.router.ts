import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";

export const OPENAPI_PATH = fileURLToPath(
  new URL("../../docs/openapi.yaml", import.meta.url),
);
const PAGE_PATH = fileURLToPath(new URL("swagger-ui.html", import.meta.url));
const SWAGGER_UI_DIR = dirname(
  fileURLToPath(import.meta.resolve("swagger-ui-dist/package.json")),
);

// Public: no session is needed to read the docs.
export const docsRouter = Router();

docsRouter.get("/", (_req, res) => {
  res.sendFile(PAGE_PATH);
});
docsRouter.get("/openapi.yaml", (_req, res) => {
  res.sendFile(OPENAPI_PATH);
});
// Only the two files the page needs, so the package's own demo page and other
// files stay out of reach.
for (const file of ["swagger-ui.css", "swagger-ui-bundle.js"]) {
  docsRouter.get(`/${file}`, (_req, res) => {
    res.sendFile(join(SWAGGER_UI_DIR, file));
  });
}
