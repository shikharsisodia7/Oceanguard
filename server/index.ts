import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { registerChatbotRoutes } from "./chatbot";
import { registerReportRoutes } from "./reports";
import { startRealtimeEngine, startGlobalTrackingEngine } from "./realtime";
import { serveStatic } from "./static";
import { createServer } from "http";
import { connectMongo, runInitialSync } from "./mongodb";
import { authRouter } from "./auth";
import { getPublicServerDomain, isPublicDomainConfigured } from "./serverDomain";

const app = express();
app.set("trust proxy", 1);
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));
app.use("/api/auth", authRouter);

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      const logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      log(logLine);
    }
  });

  next();
});

(async () => {
  // Run seeds in the background so we start serving HTTP immediately on cold start.
  // Both seed functions early-exit when data already exists, so on warm DBs this is a no-op,
  // but moving them off the critical path saves seconds on first request after a cold boot.
  import("./seed")
    .then(({ seedDatabase }) => seedDatabase())
    .catch((err) => console.error("Seed error:", err));
  import("./globalSeed")
    .then(({ seedGlobalData }) => seedGlobalData())
    .catch((err) => console.error("Global seed error:", err));

  await registerRoutes(httpServer, app);
  registerChatbotRoutes(app);
  registerReportRoutes(app);
  startRealtimeEngine();
  startGlobalTrackingEngine();

  connectMongo().then(async (mongoDb) => {
    if (mongoDb) {
      const { storage } = await import("./storage");
      await runInitialSync(storage);
    }
  }).catch(err => console.error("MongoDB init error:", err));

  app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Internal Server Error:", err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
      if (!isPublicDomainConfigured()) {
        console.error(
          "[twilio] WARNING: No public domain detected (REPLIT_DOMAINS / REPLIT_DEV_DOMAIN). " +
          "Twilio webhooks will fall back to localhost and outbound calls will play " +
          "an 'application error' message to recipients. Configure your deployment URL.",
        );
      } else {
        log(`public domain: ${getPublicServerDomain()}`, "twilio");
      }
    },
  );
})();
