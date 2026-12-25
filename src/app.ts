import express, { Application, ErrorRequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { createProxyMiddleware } from "http-proxy-middleware";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import { authenticateJWT } from "./middleware/auth";
import protectedTestRouter from "./routes/protected-test";
import healthRouter from "./routes/health";

export function createApp(): Application {
  const app = express();
  const proxies = process.env.TRUSTED_PROXY_CIDRS?.split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  if (proxies?.length) app.set("trust proxy", proxies);
  const origins = (
    process.env.WEB_ORIGIN || "http://localhost:3000,http://localhost:5173"
  ).split(",");
  app.use(
    helmet({
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      contentSecurityPolicy: {
        directives: {
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
    }),
  );
  app.use((req, res, next) => {
    const id = randomUUID();
    req.headers["x-request-id"] = id;
    res.set("X-Request-Id", id);
    if (req.path.startsWith("/api/")) {
      res.set("Cache-Control", "private, no-store");
      if (!req.path.startsWith("/api/auth/")) delete req.headers.cookie;
    }
    if (req.headers.origin && !origins.includes(req.headers.origin)) {
      res.status(403).json({ message: "Origin denied" });
      return;
    }
    next();
  });
  app.use(cors({ origin: origins, credentials: true }));
  app.use(morgan(":req[x-request-id] :method :status :response-time ms"));
  app.use("/health", healthRouter);
  app.use(
    rateLimit({
      windowMs: 60000,
      limit: 100,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.use("/protected", protectedTestRouter);
  for (const route of ["login", "register", "google", "refresh", "logout"]) {
    app.use(
      "/api/auth/" + route,
      rateLimit({
        windowMs: 60000,
        limit: 5,
        skip: (req) => req.method !== "POST",
      }),
    );
  }
  app.use(
    "/api/auth/login",
    rateLimit({ windowMs: 900000, limit: 5, skipSuccessfulRequests: true }),
  );
  app.use("/api", (req, res, next) => {
    const open =
      /^\/auth\/(register|login|google|refresh|logout|config)$/.test(
        req.path,
      ) ||
      (req.method === "GET" &&
        /^\/(products(?:\/[^/]+)?|categories|settings|ai\/(search|recommendations|summary))$/.test(
          req.path,
        ));
    if (open) return next();
    authenticateJWT(req, res, next);
  });

  const routes: [RegExp, string][] = [
    [
      /^\/api\/(auth|users|vendors|settings|payouts)(\/|$)/,
      process.env.USER_URL || "http://localhost:4101",
    ],
    [
      /^\/api\/(products|categories|cart|catalog|reviews)(\/|$)/,
      process.env.PRODUCT_URL || "http://localhost:4102",
    ],
    [
      /^\/api\/(orders|analytics)(\/|$)/,
      process.env.ORDER_URL || "http://localhost:4103",
    ],
    [/^\/api\/ai(\/|$)/, process.env.AI_URL || "http://localhost:8000"],
    [
      /^\/(vendor|storage)(\/|$)/,
      process.env.PORTAL_URL || "http://localhost:8081",
    ],
  ];
  for (const [pattern, target] of routes) {
    app.use(
      createProxyMiddleware({
        target,
        pathFilter: (path) => pattern.test(path),
        proxyTimeout: 30000,
        timeout: 35000,
        on: {
          error: (_error, _req, res) => {
            if ("writeHead" in res && !res.headersSent) {
              res.writeHead(502, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ message: "Service unavailable" }));
            }
          },
        },
      }),
    );
  }
  const onError: ErrorRequestHandler = (_error, _req, res, _next) => {
    res.status(500).json({ message: "Request failed" });
  };
  app.use(onError);
  return app;
}
