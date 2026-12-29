export function account(
  action: "requestCode" | "register" | "forgot" | "reset" | "check",
  data: object,
) {
  return fetch("/api/account", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, action }),
  });
}
