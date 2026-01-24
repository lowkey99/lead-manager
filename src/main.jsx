import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { supabase } from "./supabaseClient";
import "./index.css";
import { SessionContextProvider } from "@supabase/auth-helpers-react";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <SessionContextProvider supabaseClient={supabase}>
      <App />
    </SessionContextProvider>
  </React.StrictMode>
);
