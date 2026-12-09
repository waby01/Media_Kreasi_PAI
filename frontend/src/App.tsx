import { Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Navbar from "@/components/Navbar";
import Home from "@/pages/Home";
import RodaAyat from "@/pages/RodaAyat";
import ArenaMalaikat from "@/pages/ArenaMalaikat";
import ModeGuru from "@/pages/ModeGuru";

// One <Route> per page in src/pages; BrowserRouter already wraps this in main.tsx.
export default function App() {
  return (
    <div className="flex min-h-svh flex-col bg-background font-sans text-foreground">
      <Navbar />
      <main className="flex-1 pt-20 sm:pt-24">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/roda-ayat" element={<RodaAyat />} />
          <Route path="/arena-malaikat" element={<ArenaMalaikat />} />
          <Route path="/mode-guru" element={<ModeGuru />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer className="border-t border-slate-200/80 py-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="font-heading font-bold text-slate-700 dark:text-slate-300">KREASI PAI</span>
        {" "}— Interactive Islamic Learning Hub • Madrasah Ibtidaiyah
      </footer>
      <Toaster richColors />
    </div>
  );
}
