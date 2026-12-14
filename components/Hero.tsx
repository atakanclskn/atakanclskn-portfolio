
import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import { Profile } from '../types';
import { useLanguage } from '../lib/i18n';
import { useAdmin } from '../lib/adminContext';
import { getText } from '../lib/multiLangHelper';

interface HeroProps {
  profile: Profile;
}

export const Hero: React.FC<HeroProps> = ({ profile }) => {
  const { t, lang } = useLanguage();
  const { heroContent } = useAdmin();

  // Rotating text effect for titles
  const titles = profile.titles && profile.titles.length > 1 
    ? profile.titles 
    : [getText(heroContent.role, lang)];
  
  const [currentTitleIndex, setCurrentTitleIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (titles.length <= 1) return;
    
    const interval = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setCurrentTitleIndex((prev) => (prev + 1) % titles.length);
        setIsVisible(true);
      }, 400); // Wait for fade out before changing
    }, 3000);
    
    return () => clearInterval(interval);
  }, [titles.length]);

  // "/cv" is the site's own résumé address: English visitors get the English PDF (/cv-en) first
  const resumeHref = heroContent.resumeLink === '/cv' && lang === 'EN' ? '/cv-en' : heroContent.resumeLink;

  const scrollToProjects = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const element = document.getElementById('projects');
    if (element) {
      const offset = 80;
      const bodyRect = document.body.getBoundingClientRect().top;
      const elementRect = element.getBoundingClientRect().top;
      const elementPosition = elementRect - bodyRect;
      const offsetPosition = elementPosition - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden bg-transparent transition-colors duration-300">
      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center flex flex-col items-center w-full">
        
        <div className="mb-6 md:mb-8 animate-fade-in-up" style={{animationDelay: '0.1s'}}>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-200 dark:border-white/10 bg-white/50 dark:bg-white/5 backdrop-blur-md shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="text-xs font-medium tracking-wide text-gray-600 dark:text-gray-300">
              {getText(heroContent.status, lang)}
            </span>
          </div>
        </div>

        <div className="mb-6 md:mb-8">
          <h1 className="text-4xl md:text-7xl lg:text-8xl font-display font-bold text-gray-900 dark:text-white tracking-tight leading-[1.1] mb-4 md:mb-6 animate-fade-in-up" style={{animationDelay: '0.2s'}}>
            {getText(heroContent.greeting, lang)} {heroContent.name.split(' ')[0]}.
          </h1>
          <h2 className="text-xl md:text-4xl font-display font-medium animate-fade-in-up px-4 min-h-[2.5rem] md:min-h-[3.5rem] flex items-center justify-center" style={{animationDelay: '0.3s'}}>
            <span 
              className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary transition-all duration-400"
              style={{ 
                opacity: isVisible ? 1 : 0,
                transform: isVisible ? 'translateY(0)' : 'translateY(-10px)',
                transition: 'opacity 0.4s ease, transform 0.4s ease'
              }}
            >
              {titles.length > 1 ? titles[currentTitleIndex] : getText(heroContent.role, lang)}
            </span>
          </h2>
        </div>

        <p className="text-gray-700 dark:text-gray-300 text-base md:text-xl max-w-2xl leading-relaxed font-sans mb-10 md:mb-12 animate-fade-in-up px-4" style={{animationDelay: '0.4s'}}>
          {getText(heroContent.bio, lang)}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full px-6 animate-fade-in-up" style={{animationDelay: '0.5s'}}>
          <a 
            href="#projects" 
            onClick={scrollToProjects}
            className="w-full sm:w-auto px-8 py-4 bg-black dark:bg-white text-white dark:text-black rounded-full font-bold text-sm transition-transform hover:scale-105 flex items-center justify-center gap-2 shadow-lg hover:shadow-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            aria-label="Go to projects section"
          >
            {getText(heroContent.ctaText, lang)} <ArrowRight className="w-4 h-4" />
          </a>
          
          <a 
            href={resumeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-8 py-4 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white rounded-full font-bold text-sm hover:bg-gray-50 dark:hover:bg-white/10 transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
            aria-label="Open resume"
          >
            {t.hero.resume} <Download className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  );
};
