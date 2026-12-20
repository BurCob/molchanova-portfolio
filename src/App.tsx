import Header from "./components/Header/Header";
import Hero from "./components/Hero/Hero";
import SelectedProjects from "./components/SelectedProjects/SelectedProjects";
import Services from "./components/Services/Services";
import Process from "./components/Process/Process";
import About from "./components/About/About";
import FinalCta from "./components/FinalCta/FinalCta";
import Footer from "./components/Footer/Footer";

function App() {
  return (
    <>
      <div id="top" />
      <Header />

      <main>
        <Hero />
        <SelectedProjects />
        <Services />
        <Process />
        <About />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}

export default App;
