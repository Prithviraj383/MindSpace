/*
 * React entry point for AI Digital Memory side panel.
 */

import React from "react";
import { createRoot } from "react-dom/client";
import SidePanel from "./pages/SidePanel";
import "./styles/index.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <SidePanel />
  </React.StrictMode>
);
