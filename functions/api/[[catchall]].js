/* /api/* → SillyDev backend (public catalog surface only). */
import { proxyToBackend } from "../_backend.js";

export function onRequest(context) {
  return proxyToBackend(context.request, {}, context);
}
