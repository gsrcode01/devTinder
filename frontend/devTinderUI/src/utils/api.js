import axios from "axios";
import { BASE_URL } from "./constants";

import store from "./appStore";\nimport { removeUser } from "./userSlice";\n\nconst api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    "X-DevTinder-Request": "1",
  },
});\n
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && store.getState().user &&
      !["/login", "/signup", "/profile/view"].includes(error.config?.url)) {
    store.dispatch(removeUser());
  }
  return Promise.reject(error);
});

export default api;\n\n