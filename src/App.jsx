import { BrowserRouter, Routes, Route } from "react-router-dom";
import Header from "./components/Header.jsx";
import Hero from "./components/Hero.jsx";
import About from "./components/About.jsx";
import Skills from "./components/Skills.jsx";
import Learning from "./components/Learning.jsx";
import Projects from "./components/Projects.jsx";
import Contact from "./components/Contact.jsx";
import Footer from "./components/Footer.jsx";
import BlogPage from "./pages/Blog.jsx";
import BlogDetail from "./pages/BlogDetail.jsx";
import BurgerRush from "./pages/BurgerRush.jsx";
import useSmoothScroll from "./hooks/useSmoothScroll.js";
import useReveal from "./hooks/useReveal.js";

export default function App() {
  useSmoothScroll();
  useReveal();

  return (
    <BrowserRouter>
      <Header />
      <Routes>
        <Route
          path="/"
          element={
            <main>
              <Hero />
              <About />
              <Skills />
              <Learning />
              <Projects />
              <Contact />
            </main>
          }
        />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:id" element={<BlogDetail />} />
        <Route path="/burger-rush" element={<BurgerRush />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}