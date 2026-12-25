import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { initTelegramMiniApp } from "./lib/telegramMiniApp";

// Initialize Telegram Mini App SDK (no-op outside Telegram)
initTelegramMiniApp();

createRoot(document.getElementById("root")!).render(<App />);
