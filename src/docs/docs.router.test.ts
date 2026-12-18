import { readFileSync } from "node:fs";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { app } from "../app.ts";
import { OPENAPI_PATH } from "./docs.router.ts";

const DOCS_PREFIX = "/docs";
const HTTP_METHODS = ["get", "post", "put", "patch", "delete"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// "METHOD /path" for every route the app serves, with Express ":param"
// written as OpenAPI "{param}".
function collectRoutes(stack: unknown, prefix: string): string[] {
  if (!Array.isArray(stack)) {
    return [];
  }
  return stack.flatMap((layer: unknown): string[] => {
    if (!isRecord(layer)) {
      return [];
    }
    const { route, handle, rawPath } = layer;
    if (isRecord(route) && typeof route["path"] === "string") {
      const path = `${prefix}${route["path"] === "/" ? "" : route["path"]}`;
      const methods = isRecord(route["methods"])
        ? Object.keys(route["methods"])
        : [];
      return methods.map(
        (method) =>
          `${method.toUpperCase()} ${path.replace(/:(\w+)/g, "{$1}")}`,
      );
    }
    // A mounted router: its routes sit under the mount path.
    if (
      (isRecord(handle) || typeof handle === "function") &&
      "stack" in handle
    ) {
      const mount = typeof rawPath === "string" ? rawPath : "";
      return collectRoutes(
        handle.stack,
        `${prefix}${mount === "/" ? "" : mount}`,
      );
    }
    return [];
  });
}

function documentedEndpoints(): string[] {
  const spec: unknown = parse(readFileSync(OPENAPI_PATH, "utf8"));
  const paths = isRecord(spec) && isRecord(spec["paths"]) ? spec["paths"] : {};
  return Object.entries(paths).flatMap(([path, item]) =>
    isRecord(item)
      ? Object.keys(item)
          .filter((key) => HTTP_METHODS.includes(key))
          .map((method) => `${method.toUpperCase()} ${path}`)
      : [],
  );
}

describe("GET /docs", () => {
  it("returns the Swagger UI page without a session", async () => {
    const res = await request(app).get("/docs");

    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain("swagger-ui");
  });

  it("ignores an unknown session cookie", async () => {
    const res = await request(app).get("/docs").set("Cookie", "session=bogus");

    expect(res.status).toBe(200);
  });

  it("returns 404 for another method", async () => {
    const res = await request(app).post("/docs");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Route not found" });
  });
});

describe("files of the Swagger UI package", () => {
  it("serves the files the page needs", async () => {
    const css = await request(app).get("/docs/swagger-ui.css");
    const js = await request(app).get("/docs/swagger-ui-bundle.js");

    expect(css.status).toBe(200);
    expect(js.status).toBe(200);
  });

  it("returns 404 for the package's other files", async () => {
    const res = await request(app).get("/docs/index.html");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Route not found" });
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("returns the description file unchanged without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.text).toBe(readFileSync(OPENAPI_PATH, "utf8"));
  });
});

describe("docs/openapi.yaml", () => {
  it("lists the same endpoints as the app serves", () => {
    const routes = collectRoutes(app.router.stack, "").filter(
      (route) => !route.split(" ")[1]?.startsWith(DOCS_PREFIX),
    );

    expect(documentedEndpoints().sort()).toEqual(routes.sort());
  });
});
