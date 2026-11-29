// Central place for reading environment variables.
// Every value has a safe default so the server starts without a .env file.

// Load backend/.env during local development if it exists (Node built-in, no dotenv needed).
// In Docker / hosting, variables come from the environment instead.
try {
  process.loadEnvFile(".env");
} catch {
  // No .env file — that's fine.
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  geminiApiKey: (process.env.GEMINI_API_KEY ?? "").trim(),
  geminiModel: (process.env.GEMINI_MODEL ?? "").trim() || "gemini-flash-latest",
  // Comma-separated list of allowed browser origins. "*" allows all (fine for local/demo).
  allowedOrigins: (process.env.ALLOWED_ORIGIN ?? "*")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  // Max AI form uploads per IP per hour (protects the free API quota).
  extractLimitPerHour: Number(process.env.EXTRACT_LIMIT_PER_HOUR ?? 10),
};

export const aiEnabled = (): boolean =>
  env.geminiApiKey.length > 0 && env.geminiApiKey !== "your-gemini-api-key-here";
