const EMPLOYEE_PHOTO_VARCHAR_LIMIT = 500;
function isInlineEmployeePhotoUrl(src) {
  const trimmed = src.trim().toLowerCase();
  return trimmed.startsWith("data:") || trimmed.startsWith("blob:");
}
function isUsableEmployeePhotoPath(value) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return false;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return true;
  if (raw.startsWith("blob:")) return true;
  if (raw.startsWith("data:")) {
    if (raw.length >= EMPLOYEE_PHOTO_VARCHAR_LIMIT) return false;
    const comma = raw.indexOf(",");
    if (comma <= 0) return false;
    const payload = raw.slice(comma + 1);
    return payload.length > 16;
  }
  if (raw.startsWith("hr/employees/")) return true;
  return raw.length > 0 && raw.length < EMPLOYEE_PHOTO_VARCHAR_LIMIT;
}
function resolveEmployeePhotoPublicUrl(photoPath, supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL) {
  const raw = typeof photoPath === "string" ? photoPath.trim() : "";
  if (!raw) return null;
  if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("data:") || raw.startsWith("blob:")) {
    return raw;
  }
  if (!supabaseUrl) return raw;
  const objectPath = raw.replace(/^\/+/, "");
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/public-assets/${objectPath}`;
}
function employeeListPhotoUrl(employeeKey, cacheBuster) {
  const key = typeof employeeKey === "string" ? employeeKey.trim() : "";
  if (!key) return null;
  const suffix = cacheBuster == null || cacheBuster === "" ? "" : `?t=${cacheBuster}`;
  return `/api/hr/employees/${encodeURIComponent(key)}/photo${suffix}`;
}
function employeePhotoDisplayUrl(photoPath, cacheBuster, employeeKey) {
  const key = typeof employeeKey === "string" ? employeeKey.trim() : "";
  const resolved = resolveEmployeePhotoPublicUrl(photoPath);
  if (resolved && isUsableEmployeePhotoPath(resolved)) {
    if (isInlineEmployeePhotoUrl(resolved)) return resolved;
    if (resolved.startsWith("http://") || resolved.startsWith("https://")) {
      if (cacheBuster == null || cacheBuster === "") return resolved;
      const sep = resolved.includes("?") ? "&" : "?";
      return `${resolved}${sep}t=${cacheBuster}`;
    }
  }
  if (!key) return null;
  const suffix = cacheBuster == null || cacheBuster === "" ? "" : `?t=${cacheBuster}`;
  return `/api/hr/employees/${encodeURIComponent(key)}/photo${suffix}`;
}
function shouldPersistEmployeePhotoPath(url) {
  const raw = url.trim();
  if (!raw) return false;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw.length <= 2048;
  if (raw.startsWith("data:")) return raw.length < EMPLOYEE_PHOTO_VARCHAR_LIMIT - 8;
  return raw.length < EMPLOYEE_PHOTO_VARCHAR_LIMIT;
}
export {
  EMPLOYEE_PHOTO_VARCHAR_LIMIT,
  employeeListPhotoUrl,
  employeePhotoDisplayUrl,
  isInlineEmployeePhotoUrl,
  isUsableEmployeePhotoPath,
  resolveEmployeePhotoPublicUrl,
  shouldPersistEmployeePhotoPath
};
