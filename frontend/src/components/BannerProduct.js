import React, { useCallback, useEffect, useState } from 'react'
import { FiChevronLeft, FiChevronRight, FiPause, FiPlay } from 'react-icons/fi'

import imageb1 from '../assest/banner/1.jpg'
import imageb2 from '../assest/banner/2.jpg'
import imageb3 from '../assest/banner/3.jpg'
import imageb4 from '../assest/banner/4.jpg'
import imageWide from '../assest/banner/img.png.jpg'

import mobile1 from '../assest/banner/mobile1.jpg'
import mobile2 from '../assest/banner/mobile2.jpg'
import mobile3 from '../assest/banner/mobile3.jpg'
import mobile4 from '../assest/banner/mobile4.jpg'

/**
 * One entry per slide, pairing each desktop image with its mobile crop.
 *
 * The old component kept two separate arrays of different lengths (5 desktop, 4
 * mobile) driven by a single index, so the last desktop slide showed a blank
 * frame on mobile and the dots didn't match what was on screen. Pairing them and
 * letting <picture> fall back when no mobile crop exists removes the mismatch.
 */
const SLIDES = [
  { desktop: imageb1, mobile: mobile1, alt: 'Handwoven baskets and cane storage' },
  { desktop: imageb2, mobile: mobile2, alt: 'Traditional copper and brass utensils' },
  { desktop: imageb3, mobile: mobile3, alt: 'Handloom textiles and traditional attire' },
  { desktop: imageb4, mobile: mobile4, alt: 'Carved wooden and bamboo craft' },
  { desktop: imageWide, alt: 'Featured artisan collection' },
]

const AUTOPLAY_MS = 6000

const BannerProduct = () => {
  const [index, setIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [isHovered, setIsHovered] = useState(false)

  const goTo = useCallback((next) => {
    setIndex(((next % SLIDES.length) + SLIDES.length) % SLIDES.length)
  }, [])

  const next = useCallback(() => goTo(index + 1), [goTo, index])
  const previous = useCallback(() => goTo(index - 1), [goTo, index])

  /* Autoplay, but only when the user hasn't paused it, isn't hovering, and
     hasn't asked the OS for reduced motion. */
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (!isPlaying || isHovered || prefersReducedMotion) return

    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % SLIDES.length)
    }, AUTOPLAY_MS)

    return () => clearInterval(timer)
  }, [isPlaying, isHovered])

  // Arrow-key navigation once the carousel has focus
  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      next()
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      previous()
    }
  }

  return (
    <div className="container-page py-8 md:py-10">
      {/* <section> already carries an implicit region role once it has a label */}
      <section
        aria-roledescription="carousel"
        aria-label="Featured collections"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        className="group relative overflow-hidden rounded-2xl bg-ink-200 shadow-card"
      >
        {/* --- Track --- */}
        <div
          className="flex transition-transform duration-700 ease-out-soft"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {SLIDES.map((slide, slideIndex) => (
            <div
              key={slide.desktop}
              className="w-full shrink-0"
              aria-hidden={slideIndex !== index}
            >
              <picture>
                {slide.mobile && <source media="(max-width: 767px)" srcSet={slide.mobile} />}
                <img
                  src={slide.desktop}
                  alt={slide.alt}
                  loading={slideIndex === 0 ? 'eager' : 'lazy'}
                  className="h-56 w-full object-cover sm:h-72 md:h-80 lg:h-[22rem]"
                />
              </picture>
            </div>
          ))}
        </div>

        {/* --- Arrows (desktop) --- */}
        <button
          type="button"
          onClick={previous}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-ink-800 shadow-card backdrop-blur transition-all hover:bg-white hover:text-clay-700 md:block"
        >
          <FiChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={next}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-ink-800 shadow-card backdrop-blur transition-all hover:bg-white hover:text-clay-700 md:block"
        >
          <FiChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* --- Controls --- */}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 bg-gradient-to-t from-ink-950/60 to-transparent p-4">
          <ul className="flex items-center gap-2">
            {SLIDES.map((slide, slideIndex) => (
              <li key={slide.desktop}>
                <button
                  type="button"
                  onClick={() => goTo(slideIndex)}
                  aria-label={`Go to slide ${slideIndex + 1} of ${SLIDES.length}`}
                  aria-current={slideIndex === index}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    slideIndex === index
                      ? 'w-7 bg-white'
                      : 'w-3 bg-white/50 hover:bg-white/80'
                  }`}
                />
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => setIsPlaying((playing) => !playing)}
            aria-label={isPlaying ? 'Pause slideshow' : 'Play slideshow'}
            className="ml-1 rounded-full p-1.5 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
          >
            {isPlaying ? (
              <FiPause className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <FiPlay className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Announces slide changes without moving focus */}
        <p className="sr-only" aria-live="polite">
          Slide {index + 1} of {SLIDES.length}: {SLIDES[index].alt}
        </p>
      </section>
    </div>
  )
}

export default BannerProduct
