import api from "./api";

export async function readSession(config) {
  const response = await api.get("/profile/view", {
    ...config,
    validateStatus: (status) => status === 200 || status === 401,
  });
  if (response.headers["x-devtinder-session"] !== "1" ||
      !response.headers["content-type"]?.startsWith("application/json")) {
    throw new Error("The sign-in service is unavailable. Try again shortly.");
  }
  if (response.status === 401) return null;
  if (!response.data?.data?._id) {
    throw new Error("Could not confirm your account session. Try again.");
  }
  return response.data.data;
}
