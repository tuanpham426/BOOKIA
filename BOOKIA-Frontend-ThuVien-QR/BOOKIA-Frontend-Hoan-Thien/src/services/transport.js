export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}
/** @param {string} value */
export function normalizeUrl(value) {
  const u = new URL(value.trim());
  if (
    !["http:", "https:"].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.search ||
    u.hash
  )
    throw new Error(
      "Dùng URL HTTP/HTTPS, không chứa tài khoản, query hoặc fragment.",
    );
  return u.href.replace(/\/$/, "");
}
/** @param {string} base
 * @param {string} path
 * @param {{signal?:AbortSignal, timeout?:number,method?:string,body?:unknown,headers?:Record<string,string>}} [options] */
export async function request(
  base,
  path,
  { signal, timeout = 10000, method = "GET", body, headers = {} } = {},
) {
  const url = normalizeUrl(base) + path;
  if (globalThis.location?.protocol === "https:" && url.startsWith("http:"))
    throw new Error(
      "HTTPS không thể gọi HTTP. Hãy dùng HTTPS/ngrok hoặc reverse proxy.",
    );
  const timer = new AbortController();
  const id = setTimeout(
    () => timer.abort(new Error("Quá thời gian chờ kết nối.")),
    timeout,
  );
  const combined = signal
    ? AbortSignal.any([signal, timer.signal])
    : timer.signal;
  try {
    const hasBody = body !== undefined;
    const response = await fetch(url, {
      method,
      signal: combined,
      headers: {
        Accept: "application/json",
        ...headers,
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
      },
      ...(hasBody ? { body: JSON.stringify(body) } : {}),
    });
    if (response.status === 401 && headers.Authorization?.startsWith("Bearer ") && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("bookia:unauthorized", {
        detail: { token: headers.Authorization.slice(7) },
      }));
    }
    const text = await response.text();
    let data;
    try {
      data = text ? JSON.parse(text) : undefined;
    } catch {
      throw new HttpError(
        response.status,
        `HTTP ${response.status}: phản hồi không phải JSON.`,
      );
    }
    if (!response.ok)
      throw new HttpError(
        response.status,
        `HTTP ${response.status}: ${(data?.message || response.statusText) + (data?.operationId ? ` [Operation: ${data.operationId}]` : "")}${data?.validationErrors ? " — " + Object.values(data.validationErrors).join("; ") : ""}`,
      );
    return data;
  } catch (e) {
    if (timer.signal.aborted) throw new Error("Quá thời gian chờ kết nối.");
    if (e instanceof TypeError)
      throw new Error(
        "Không kết nối được. Kiểm tra địa chỉ, cổng, firewall, CORS và HTTPS.",
      );
    throw e;
  } finally {
    clearTimeout(id);
  }
}
