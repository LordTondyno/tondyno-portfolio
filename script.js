
(() => {

  // ==========================================
  // GLOBAL SETTINGS
  // ==========================================

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const reducedMotion = prefersReducedMotion;


  // ==========================================
  // HERO SLIDESHOW - OPTIMIZED LOADING
  // ==========================================

  const heroSlideshow = document.querySelector(".hero-slideshow");

  const heroPhotos = Array.isArray(window.HERO_PHOTOS)
    ? window.HERO_PHOTOS
    : [];

  if (
    heroSlideshow &&
    heroPhotos.length > 1 &&
    !prefersReducedMotion
  ) {
    heroSlideshow.replaceChildren();

    const slides = new Array(heroPhotos.length);

    let heroActiveIndex = 0;
    let slideshowStarted = false;
    let slideshowTimer = null;

    function createSlide(index) {
      if (slides[index]) return slides[index];

      const img = document.createElement("img");

      img.className = "hero-slide";
      img.alt = "";
      img.decoding = "async";
      img.loading = "eager";
      img.fetchPriority = index === 0 ? "high" : "low";
      img.src = heroPhotos[index];

      slides[index] = img;

      heroSlideshow.appendChild(img);

      return img;
    }

    function preloadNext() {
      const nextIndex =
        (heroActiveIndex + 1) % heroPhotos.length;

      createSlide(nextIndex);
    }

    function scheduleNext() {
      if (slideshowTimer) {
        window.clearTimeout(slideshowTimer);
      }

      slideshowTimer = window.setTimeout(
        showNextSlide,
        5000
      );
    }

    function showNextSlide() {
      const nextIndex =
        (heroActiveIndex + 1) % heroPhotos.length;

      const nextSlide = createSlide(nextIndex);

      if (!nextSlide.complete || !nextSlide.naturalWidth) {
        nextSlide.addEventListener(
          "load",
          () => activateSlide(nextIndex),
          { once: true }
        );

        nextSlide.addEventListener(
          "error",
          scheduleNext,
          { once: true }
        );

        return;
      }

      activateSlide(nextIndex);
    }

    function activateSlide(nextIndex) {
      const currentSlide = slides[heroActiveIndex];
      const nextSlide = slides[nextIndex];

      if (!nextSlide || !nextSlide.naturalWidth) {
        scheduleNext();
        return;
      }

      if (currentSlide) {
        currentSlide.classList.remove("active");
      }

      nextSlide.classList.add("active");

      heroActiveIndex = nextIndex;

      preloadNext();
      scheduleNext();
    }

    const firstSlide = createSlide(0);

    function startSlideshow() {
      if (slideshowStarted) return;

      slideshowStarted = true;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          firstSlide.classList.add("active");
        });
      });

      preloadNext();
      scheduleNext();
    }

    if (firstSlide.complete && firstSlide.naturalWidth) {
      startSlideshow();
    } else {
      firstSlide.addEventListener(
        "load",
        startSlideshow,
        { once: true }
      );
    }
  }


  // ==========================================
  // LENIS SMOOTH SCROLL - DESKTOP ONLY
  // ==========================================

  const isDesktop = window.matchMedia(
    "(min-width: 601px)"
  ).matches;

  if (
    !prefersReducedMotion &&
    isDesktop &&
    window.Lenis
  ) {
    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      wheelMultiplier: 0.85,
      syncTouch: false,
      anchors: true
    });

    let rafId;

    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }

    rafId = requestAnimationFrame(raf);

    document.addEventListener("visibilitychange", () => {
      cancelAnimationFrame(rafId);

      if (!document.hidden) {
        rafId = requestAnimationFrame(raf);
      }
    });
  }


  // ==========================================
  // LOAD AND RANDOMIZE PHOTOS
  // ==========================================

  const photos = Array.isArray(window.PORTFOLIO_PHOTOS)
    ? [...window.PORTFOLIO_PHOTOS]
    : [];

  // Fisher-Yates shuffle

  for (let i = photos.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [photos[i], photos[j]] =
      [photos[j], photos[i]];
  }


  // ==========================================
  // ELEMENTS
  // ==========================================

  const gallery = document.getElementById("gallery");
  const count = document.getElementById("photo-count");
  const empty = document.getElementById("empty-state");

  const dialog = document.getElementById("lightbox");
  const preview = document.getElementById("lightbox-image");
  const caption = document.getElementById("lightbox-caption");

  const year = document.getElementById("year");
  const clock = document.getElementById("prague-time");

  if (!gallery) return;


  // ==========================================
  // STATE
  // ==========================================

  let activeIndex = 0;
  let photoLoadToken = 0;

  let touchStartX = 0;
  let touchStartY = 0;

  let isClosing = false;

  const failedPhotos = new Set();


  // ==========================================
  // YEAR
  // ==========================================

  if (year) {
    year.textContent = new Date().getFullYear();
  }


  // ==========================================
  // PRAGUE CLOCK
  // ==========================================

  function updateClock() {
    if (!clock) return;

    clock.textContent =
      "PRAGUE · " +
      new Intl.DateTimeFormat("cs-CZ", {
        timeZone: "Europe/Prague",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).format(new Date());
  }

  updateClock();

  if (clock) {
    window.setInterval(updateClock, 1000);
  }


  // ==========================================
  // PHOTO LABEL
  // ==========================================

  function label(photo) {
    return [
      photo.title || "Untitled",
      photo.year || ""
    ].filter(Boolean).join(" · ");
  }


  // ==========================================
  // AVAILABLE PHOTOS
  // ==========================================

  function availablePhotos() {
    return photos
      .map((photo, index) => ({
        photo,
        index
      }))
      .filter(item => !failedPhotos.has(item.index));
  }


  // ==========================================
  // UPDATE PHOTO COUNT
  // ==========================================

  function updateCount() {
    if (count) {
      count.textContent = String(
        availablePhotos().length
      ).padStart(2, "0");
    }

    if (empty) {
      empty.hidden = availablePhotos().length > 0;
    }
  }


  // ==========================================
  // LIGHTBOX ARROW POSITION
  // ==========================================

  function positionLightboxArrows() {
    const prev = document.querySelector(".lightbox-prev");
    const next = document.querySelector(".lightbox-next");

    if (!preview || !dialog || !prev || !next) {
      return;
    }

    if (!window.matchMedia("(max-width: 600px)").matches) {
      prev.style.top = "";
      next.style.top = "";
      return;
    }

    const imageRect = preview.getBoundingClientRect();
    const dialogRect = dialog.getBoundingClientRect();

    if (!imageRect.height) return;

    const center =
      imageRect.top +
      imageRect.height / 2 -
      dialogRect.top;

    prev.style.top = `${center}px`;
    next.style.top = `${center}px`;
  }

  if (preview) {
    preview.addEventListener(
      "load",
      positionLightboxArrows
    );
  }

  window.addEventListener(
    "resize",
    positionLightboxArrows
  );


  // ==========================================
  // LIGHTBOX
  // ==========================================

  function showPhoto(index, direction = 0) {
    const available = availablePhotos();

    if (!available.length || !preview) return;

    const selected = available.find(
      item => item.index === index
    ) || available[0];

    activeIndex = selected.index;

    const photo = selected.photo;
    const fullSrc = photo.fullSrc || photo.src;
    const token = ++photoLoadToken;

    if (caption) {
      const position = available.findIndex(
        item => item.index === activeIndex
      ) + 1;

      caption.textContent =
        `${label(photo)} — ${String(position).padStart(2, "0")} / ${String(available.length).padStart(2, "0")}`;
    }

    if (direction === 0 || reducedMotion) {
      preview.classList.remove(
        "photo-next",
        "photo-prev"
      );

      preview.src = fullSrc;
      preview.alt = label(photo);

      return;
    }

    const preloader = new Image();

    preloader.onload = () => {
      if (token !== photoLoadToken) return;

      preview.classList.remove(
        "photo-next",
        "photo-prev"
      );

      preview.src = fullSrc;
      preview.alt = label(photo);

      void preview.offsetWidth;

      preview.classList.add(
        direction > 0
          ? "photo-next"
          : "photo-prev"
      );
    };

    preloader.onerror = () => {
      if (token !== photoLoadToken) return;

      preview.classList.remove(
        "photo-next",
        "photo-prev"
      );

      preview.src = fullSrc;
      preview.alt = label(photo);
    };

    preloader.src = fullSrc;
  }


  // ==========================================
  // LIGHTBOX NAVIGATION
  // ==========================================

  function navigate(direction) {
    if (isClosing) return;

    const available = availablePhotos();

    if (available.length < 2) return;

    const current = available.findIndex(
      item => item.index === activeIndex
    );

    const next =
      (current + direction + available.length) %
      available.length;

    showPhoto(available[next].index, direction);
  }


  // ==========================================
  // OPEN PHOTO
  // ==========================================

  function openPhoto(index) {
    if (isClosing) return;

    showPhoto(index);

    if (dialog && !dialog.open) {
      dialog.classList.remove("is-closing");
      dialog.showModal();
    }
  }


  // ==========================================
  // ANIMATED LIGHTBOX CLOSE
  // ==========================================

  function closeLightbox() {
    if (!dialog || !dialog.open || isClosing) {
      return;
    }

    isClosing = true;

    dialog.classList.add("is-closing");

    const finishClosing = () => {
      if (!dialog.open) return;

      dialog.close();
    };

    dialog.addEventListener(
      "animationend",
      function onAnimationEnd(event) {
        if (event.target !== dialog) return;

        dialog.removeEventListener(
          "animationend",
          onAnimationEnd
        );

        if (dialog.classList.contains("is-closing")) {
          finishClosing();
        }
      }
    );

    window.setTimeout(finishClosing, 500);
  }


  // ==========================================
  // IMAGE REVEAL
  // ==========================================

  function prepareReveal(img, card) {
    return {
      enterView() {
        card.classList.add("is-visible");
      }
    };
  }


  // ==========================================
  // BUILD GALLERY
  // ==========================================

  const revealTargets = new Map();

  photos.forEach((photo, index) => {
    const button = document.createElement("button");

    button.className = "photo-card";
    button.type = "button";

    button.setAttribute(
      "aria-label",
      "Open photograph: " + label(photo)
    );

    const img = document.createElement("img");

    img.alt = label(photo);
    img.decoding = "async";
    img.style.width = "100%";
    img.style.height = "auto";

    // Controlled image loading

    img.loading = index < 3 ? "eager" : "lazy";
    img.fetchPriority = index === 0 ? "high" : "auto";

    img.src = photo.src;

    const meta = document.createElement("span");

    meta.className = "photo-caption";

    const title = document.createElement("span");

    title.textContent =
      photo.title || "Untitled";

    const photoYear = document.createElement("span");

    photoYear.textContent =
      photo.year || "";

    meta.append(title, photoYear);

    button.append(img, meta);

    const reveal = prepareReveal(img, button);

    button.addEventListener("click", () => {
      openPhoto(index);
    });

    button.addEventListener("mouseenter", () => {
      const fullSrc = photo.fullSrc || photo.src;

      const preloader = new Image();
      preloader.src = fullSrc;
    });

    button.addEventListener("touchstart", () => {
      const fullSrc = photo.fullSrc || photo.src;

      const preloader = new Image();
      preloader.src = fullSrc;
    }, { passive: true });

    img.addEventListener("error", () => {
      failedPhotos.add(index);

      button.remove();

      revealTargets.delete(button);

      updateCount();

      requestMobileGalleryUpdate();
    });

    gallery.append(button);

    revealTargets.set(button, reveal);
  });

  updateCount();


  // ==========================================
  // MOBILE HORIZONTAL SCROLL GALLERY
  // ==========================================

  const mobileGalleryQuery = window.matchMedia(
    "(max-width: 600px)"
  );

  const mobileGalleryWrapper = document.querySelector(
    ".mobile-gallery-scroll"
  );

  const mobileGallerySticky = document.querySelector(
    ".mobile-gallery-sticky"
  );

  const mobileGalleryTrack = gallery;

  const mobileGalleryHeader = document.querySelector(
    ".site-header"
  );

  let mobileGalleryFrame = null;

  function updateMobileGallery() {
    if (
      !mobileGalleryWrapper ||
      !mobileGallerySticky ||
      !mobileGalleryTrack
    ) {
      return;
    }

    // Desktop: remove mobile-specific inline styles.

    if (!mobileGalleryQuery.matches) {
      mobileGalleryWrapper.style.height = "";
      mobileGallerySticky.style.top = "";
      mobileGallerySticky.style.height = "";
      mobileGallerySticky.style.position = "";
      mobileGallerySticky.style.overflowX = "";
      mobileGalleryTrack.style.transform = "";
      return;
    }

    // Reduced motion: allow manual horizontal scrolling.

    if (reducedMotion) {
      mobileGalleryWrapper.style.height = "auto";
      mobileGallerySticky.style.position = "static";
      mobileGallerySticky.style.top = "auto";
      mobileGallerySticky.style.height = "auto";
      mobileGallerySticky.style.overflowX = "auto";
      mobileGalleryTrack.style.transform = "none";
      return;
    }

    mobileGallerySticky.style.position = "sticky";
    mobileGallerySticky.style.overflowX = "hidden";

    const headerHeight = mobileGalleryHeader
      ? mobileGalleryHeader.getBoundingClientRect().height
      : 0;

    mobileGallerySticky.style.top = `${headerHeight}px`;

    const stickyHeight = Math.max(
      1,
      window.innerHeight - headerHeight
    );

    mobileGallerySticky.style.height = `${stickyHeight}px`;

    const galleryWidth = mobileGalleryTrack.scrollWidth;
    const visibleWidth = mobileGallerySticky.clientWidth;

    const horizontalDistance = Math.max(
      0,
      galleryWidth - visibleWidth
    );

    // Vertical scroll distance matches horizontal travel distance.

    const wrapperHeight =
      stickyHeight + horizontalDistance;

    mobileGalleryWrapper.style.height = `${wrapperHeight}px`;

    const wrapperTop =
      mobileGalleryWrapper.getBoundingClientRect().top +
      window.scrollY;

    const scrollStart = wrapperTop - headerHeight;

    const progress = horizontalDistance > 0
      ? Math.min(
          1,
          Math.max(
            0,
            (window.scrollY - scrollStart) / horizontalDistance
          )
        )
      : 0;

    const translateX = horizontalDistance * progress;

    mobileGalleryTrack.style.transform =
      `translate3d(${-translateX}px, 0, 0)`;
  }

  function requestMobileGalleryUpdate() {
    if (mobileGalleryFrame !== null) {
      return;
    }

    mobileGalleryFrame = requestAnimationFrame(() => {
      updateMobileGallery();
      mobileGalleryFrame = null;
    });
  }

  if (mobileGalleryWrapper && mobileGalleryTrack) {
    window.addEventListener(
      "scroll",
      requestMobileGalleryUpdate,
      { passive: true }
    );

    window.addEventListener(
      "resize",
      requestMobileGalleryUpdate,
      { passive: true }
    );

    mobileGalleryQuery.addEventListener(
      "change",
      requestMobileGalleryUpdate
    );

    // Recalculate after images finish loading.

    gallery.addEventListener(
      "load",
      requestMobileGalleryUpdate,
      true
    );

    requestMobileGalleryUpdate();
  }


  // ==========================================
  // SCROLL-BASED REVEAL
  // ==========================================

  if (
    reducedMotion ||
    !("IntersectionObserver" in window)
  ) {
    revealTargets.forEach((reveal, card) => {
      card.classList.add("is-visible");
    });

  } else {

    // Reveal cards one by one instead of all at once.

    const revealQueue = [];
    const queuedCards = new Set();

    let revealTimer = null;

    function processRevealQueue() {
      if (!revealQueue.length) {
        revealTimer = null;
        return;
      }

      const card = revealQueue.shift();

      queuedCards.delete(card);

      if (card.isConnected) {
        card.classList.add("is-visible");
      }

      // Delay between each photograph.

      revealTimer = window.setTimeout(
        processRevealQueue,
        180
      );
    }

    const observer = new IntersectionObserver(
      entries => {
        const newlyVisible = entries
          .filter(entry => entry.isIntersecting)
          .map(entry => entry.target)
          .filter(card =>
            revealTargets.has(card) &&
            !card.classList.contains("is-visible") &&
            !queuedCards.has(card)
          );

        // Keep reveal sequence in gallery order.

        newlyVisible.sort((a, b) => {
          const position = a.compareDocumentPosition(b);

          return position & Node.DOCUMENT_POSITION_FOLLOWING
            ? -1
            : 1;
        });

        newlyVisible.forEach(card => {
          queuedCards.add(card);
          revealQueue.push(card);

          observer.unobserve(card);
        });

        if (revealTimer === null && revealQueue.length) {
          processRevealQueue();
        }
      },
      {
        threshold: 0,
        rootMargin: "0px 0px 100px 0px"
      }
    );

    revealTargets.forEach((reveal, card) => {
      observer.observe(card);
    });
  }


  // ==========================================
  // LIGHTBOX CONTROLS
  // ==========================================

  const closeButton =
    document.querySelector(".lightbox-close");

  const prevButton =
    document.querySelector(".lightbox-prev");

  const nextButton =
    document.querySelector(".lightbox-next");

  if (closeButton && dialog) {
    closeButton.addEventListener("click", () => {
      closeLightbox();
    });
  }

  if (prevButton) {
    prevButton.addEventListener("click", () => {
      navigate(-1);
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", () => {
      navigate(1);
    });
  }


  // ==========================================
  // LIGHTBOX EVENTS
  // ==========================================

  if (dialog) {

    // Click outside photograph

    dialog.addEventListener("click", event => {
      if (event.target === dialog) {
        closeLightbox();
      }
    });

    // Escape key

    dialog.addEventListener("cancel", event => {
      event.preventDefault();

      closeLightbox();
    });

    dialog.addEventListener("close", () => {
      dialog.classList.remove("is-closing");

      isClosing = false;

      if (preview) {
        preview.removeAttribute("src");
      }
    });
  }


  // ==========================================
  // KEYBOARD NAVIGATION
  // ==========================================

  document.addEventListener("keydown", event => {
    if (!dialog || !dialog.open) return;

    if (event.key === "ArrowLeft") {
      event.preventDefault();

      navigate(-1);
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();

      navigate(1);
    }
  });


  // ==========================================
  // MOBILE SWIPE
  // ==========================================

  if (dialog && preview) {

    dialog.addEventListener(
      "touchstart",
      event => {
        touchStartX =
          event.changedTouches[0].screenX;

        touchStartY =
          event.changedTouches[0].screenY;
      },
      { passive: true }
    );

    dialog.addEventListener(
      "touchend",
      event => {
        const endX =
          event.changedTouches[0].screenX;

        const endY =
          event.changedTouches[0].screenY;

        const diffX = endX - touchStartX;
        const diffY = endY - touchStartY;

        if (
          Math.abs(diffX) > 55 &&
          Math.abs(diffX) > Math.abs(diffY)
        ) {
          navigate(diffX < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );
  }

})();
