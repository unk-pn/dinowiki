'use client';

import { useEffect, useRef } from 'react';

import { styles as s } from './styles';

interface StoryProps {
  title: string;
  phrases: string[];
}

export function Story({ title, phrases }: StoryProps) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = ref.current;
    const copy = section?.querySelector('p');
    if (!section || !copy) return;
    const media = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let dispose: (() => void) | undefined;
    let active = true;
    let pinned: boolean | undefined;
    async function update() {
      if (!section || !copy) return;
      const fits = window.innerWidth >= 800 && copy.offsetHeight + 200 < window.innerHeight;
      if (media.matches && pinned === fits) return;
      dispose?.();
      dispose = undefined;
      pinned = undefined;
      section.removeAttribute('data-motion');
      if (!media.matches) return;
      const engine = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).catch(
        () => null
      );
      if (!engine || !active || !media.matches || pinned !== undefined) return;
      const [{ gsap }, { ScrollTrigger }] = engine;
      gsap.registerPlugin(ScrollTrigger);
      pinned = fits;
      if (fits) section.setAttribute('data-motion', '');
      const context = gsap.context(() => {
        gsap.fromTo(
          copy.querySelectorAll('span > span'),
          { opacity: 0.5 },
          {
            opacity: 1,
            duration: 5,
            stagger: 1,
            ease: 'sine.inOut',
            scrollTrigger: {
              trigger: section,
              start: fits ? 'top top' : 'top 80%',
              end: fits ? 'bottom bottom' : 'bottom 82%',
              scrub: 0.2,
            },
          }
        );
      }, section);
      dispose = () => context.revert();
    }
    const observer = new ResizeObserver(update);
    observer.observe(copy);
    media.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => {
      active = false;
      observer.disconnect();
      media.removeEventListener('change', update);
      window.removeEventListener('resize', update);
      dispose?.();
      section.removeAttribute('data-motion');
    };
  }, []);
  return (
    <section ref={ref} id="about" className={s.story}>
      <div>
        <h2 className={s.label}>{title}</h2>
        <p>
          {phrases.map((phrase) => (
            <span key={phrase}>
              {phrase.split(' ').map((word, i) => (
                <span key={i}>{word} </span>
              ))}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
