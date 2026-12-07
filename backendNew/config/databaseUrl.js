/**
 * Prisma only reads DATABASE_URL. If you prefer split vars in .env,
 * we build the URL here before the app or Prisma CLI connects.
 */
export function ensureDatabaseUrl() {
    const existing = process.env.DATABASE_URL?.trim();
    if (existing) {
        return existing;
    }

    const host = process.env.DB_HOST?.trim();
    const port = process.env.DB_PORT?.trim() || "3306";
    const user = process.env.DB_USER?.trim();
    const password = process.env.DB_PASSWORD ?? "";
    const database = process.env.DB_NAME?.trim();
    const provider = (process.env.DB_PROVIDER || "mysql").trim().toLowerCase();

    if (!host || !user || !database) {
        throw new Error(
            "Missing database config. Set DATABASE_URL, or set DB_HOST, DB_USER, DB_NAME (and DB_PASSWORD, DB_PORT if needed)."
        );
    }

    const scheme =
        provider === "postgresql" || provider === "postgres" ? "postgresql" : "mysql";

    const auth =
        password === ""
            ? encodeURIComponent(user)
            : `${encodeURIComponent(user)}:${encodeURIComponent(password)}`;

    const url = `${scheme}://${auth}@${host}:${port}/${database}`;
    process.env.DATABASE_URL = url;
    return url;
}