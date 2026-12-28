import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { BagProvider } from "@/site/bag";
import { Footer, Header } from "@/site/parts";
import { Candles, Gifting, Home, Lost, Make, Sachets, Track } from "@/site/pages";

/** Designs to choose from, at /design and /preview. Only exist while developing. */
const Design = import.meta.env.DEV ? lazy(() => import("@/site/lab/Design")) : null;
const Preview = import.meta.env.DEV ? lazy(() => import("@/site/Preview")) : null;

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const App = () => (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <BagProvider>
        <ScrollToTop />
        <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
        <Header />
        <main id="main" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/sachets" element={<Sachets />} />
            <Route path="/make" element={<Make />} />
            <Route path="/candles" element={<Candles />} />
            <Route path="/gifting" element={<Gifting />} />
            <Route path="/track" element={<Track />} />
            {/* Links from the old site keep working */}
            <Route path="/wax-sachets" element={<Navigate to="/sachets" replace />} />
            <Route path="/jar" element={<Navigate to="/candles?type=jars" replace />} />
            <Route path="/mould" element={<Navigate to="/candles?type=shaped" replace />} />
            <Route path="/festive" element={<Navigate to="/candles" replace />} />
            {Preview && <Route path="/preview" element={<Suspense><Preview /></Suspense>} />}
            {Design && <Route path="/design" element={<Suspense><Design /></Suspense>} />}
            <Route path="*" element={<Lost />} />
          </Routes>
        </main>
        <Footer />
      </BagProvider>
    </BrowserRouter>
);

export default App;
