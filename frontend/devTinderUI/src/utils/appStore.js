import { combineReducers, configureStore } from "@reduxjs/toolkit";
import user, { removeUser } from "./userSlice";
import feed from "./feedSlice";
import connections from "./connectionSlice";
import requests from "./requestSlice";

const reducers = combineReducers({ user, feed, connections, requests });

export default configureStore({
  reducer: (state, action) => reducers(removeUser.match(action) ? undefined : state, action),
});\n\n