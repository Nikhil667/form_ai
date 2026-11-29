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
  // Comma-separated list of allowed browser origins. "*" allows all (fine for local/demo).
  allowedOrigins: (process.env.ALLOWED_ORIGIN ?? "*")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
};
