import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./styles.css";
import Home from "./pages/Home";
import Setup from "./pages/Setup";
import Interview from "./pages/Interview";
import Report from "./pages/Report";
import History from "./pages/History";
import Shared from "./pages/Shared";
import { getTheme } from "./lib/theme";

// Apply saved theme before render
if (typeof document !== "undefined") {
  document.documentElement.setAttribute("data-theme", getTheme());
}

// Preload voices for speech synthesis
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/interview" element={<Interview />} />
        <Route path="/report" element={<Report />} />
        <Route path="/history" element={<History />} />
        <Route path="/shared" element={<Shared />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
