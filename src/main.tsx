import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter, Route, Routes } from "react-router-dom";
import App from "./App";
import Privacy from "./pages/Privacy";
import TermsOfUse from "./pages/TermsOfUse";

// HashRouter avoids server-side rewrite rules, which keeps hosting simple for
// a POC — the whole app is a single index.html regardless of the route Teams
// deep-links to.
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/tab" element={<App />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/termsofuse" element={<TermsOfUse />} />
      </Routes>
    </HashRouter>
  </React.StrictMode>
);
