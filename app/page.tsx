import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";
import AboutSection from "./components/AboutSection";
import PropertiesSection from "./components/PropertiesSection";
import VideoStatsSection from "./components/VideoStatsSection";
import TestimonialsSection from "./components/TestimonialsSection";
import BlogSection from "./components/BlogSection";
import ContactSection from "./components/ContactSection";
import Footer from "./components/Footer";
import AdSection from "./components/AdSection";
import ToursSection from "./components/ToursSection";

export default function Home() {
  return (
    <main>
      <Navbar />
      <HeroSection />
      <AboutSection />
      <PropertiesSection />
      <ToursSection />
      <VideoStatsSection />
      <AdSection placement="home" />
      <TestimonialsSection />
      <BlogSection />
      <ContactSection />
      <Footer />
    </main>
  );
}
