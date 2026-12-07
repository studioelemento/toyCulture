import { configDotenv } from "dotenv";
import { ensureDatabaseUrl } from "../config/databaseUrl.js";

configDotenv();
ensureDatabaseUrl();