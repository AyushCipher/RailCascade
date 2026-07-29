import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/layout/Layout";
import OverviewPage from "./pages/OverviewPage";
import NetworkPage from "./pages/NetworkPage";
import HeatmapPage from "./pages/HeatmapPage";
import RiskMapPage from "./pages/RiskMapPage";
import SimulatorPage from "./pages/SimulatorPage";
import ModelsPage from "./pages/ModelsPage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/network" element={<NetworkPage />} />
          <Route path="/heatmap" element={<HeatmapPage />} />
          <Route path="/risk-map" element={<RiskMapPage />} />
          <Route path="/simulator" element={<SimulatorPage />} />
          <Route path="/models" element={<ModelsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
