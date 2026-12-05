const num = (v: string | undefined, fallback: number) => (Number(v) > 0 ? Number(v) : fallback);

export const maxUploadBytes = () => Math.min(num(process.env.MAX_UPLOAD_MB, 100), 5120) * 1024 * 1024;
export const quotaBytes = () => num(process.env.STORAGE_QUOTA_MB, 0) * 1024 * 1024 || null;
export const storageConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
export const password = () => process.env.PAGEMANAGER_PASSWORD || "";
/** Without a password, access is open in development and locked in production. */
export const lockedOut = () => !password() && process.env.NODE_ENV === "production";
