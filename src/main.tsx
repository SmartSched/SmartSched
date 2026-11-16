
  import { createRoot } from "react-dom/client";
  import { Analytics } from "@vercel/analytics/react";
  import { SpeedInsights } from "@vercel/speed-insights/react";
  import App from "./app/App.tsx";
  import "./styles/index.css";
  import { startWaking } from "./app/lib/wake";

  // Wake the API server and scheduler right away; they sleep when idle and take a while to start.
  startWaking();

  // Vercel Analytics (visitors, page views) and Speed Insights (real-user load timings).
  // Both only send data from the deployed site, not localhost.
  createRoot(document.getElementById("root")!).render(
    <>
      <App />
      <Analytics />
      <SpeedInsights />
    </>
  );
