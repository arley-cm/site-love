/* Interações da página, sem bibliotecas nem instalação. Otimizado para celular. */
(() => {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Barra de oferta com a data de hoje no horário de Brasília.
  const oferta = document.querySelector('[data-oferta]');
  const updateDate = () => {
    if (!oferta) return;
    try {
      const date = new Intl.DateTimeFormat('pt-BR', {
        timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric'
      }).format(new Date());
      oferta.textContent = `OFERTA DISPONÍVEL HOJE · ${date}`;
    } catch (e) { /* navegador antigo: mantém o texto padrão */ }
  };
  updateDate();
  setInterval(updateDate, 60000);

  // Botões "QUERO MEUS TRAÇADOS" levam até os planos.
  const pricing = document.getElementById('pricing');
  document.querySelectorAll('[data-planos]').forEach(button => {
    button.addEventListener('click', () => {
      if (!pricing) return;
      const top = pricing.getBoundingClientRect().top + window.pageYOffset - 8;
      window.scrollTo({ top, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    });
  });

  // Perguntas frequentes: uma resposta aberta por vez.
  const questions = [...document.querySelectorAll('[data-pergunta]')];
  const setQuestion = (button, open) => {
    const card = button.closest('[data-faq]');
    if (!card) return;
    button.setAttribute('aria-expanded', String(open));
    const answer = card.querySelector('[data-resposta]');
    if (answer) answer.hidden = !open;
    card.style.boxShadow = `0 ${open ? '8px 25px' : '2px 10px'} hsl(var(--lp-dark) / ${open ? 0.12 : 0.06})`;
    const badge = button.lastElementChild;
    if (!badge) return;
    badge.style.backgroundColor = open ? 'hsl(var(--lp-lime))' : 'hsl(var(--lp-accent) / 0.1)';
    const svg = badge.querySelector('svg');
    if (svg) {
      svg.style.color = open ? 'hsl(var(--lp-black))' : 'hsl(var(--lp-accent))';
      svg.innerHTML = '<path d="M5 12h14"></path>' + (open ? '' : '<path d="M12 5v14"></path>');
    }
  };
  questions.forEach(button => button.addEventListener('click', () => {
    const shouldOpen = button.getAttribute('aria-expanded') !== 'true';
    questions.forEach(q => setQuestion(q, q === button && shouldOpen));
  }));

  // Carrosséis que andam sozinhos e aceitam arrastar (dedo ou mouse), setas e teclado.
  // Só se movem quando aparecem na tela, para não pesar o celular.
  document.querySelectorAll('[data-carrossel]').forEach(section => {
    const viewport = section.querySelector('[data-janela]');
    if (!viewport || !viewport.firstElementChild) return;
    const track = viewport.firstElementChild;
    const slides = [...track.children];
    if (!slides.length) return;
    const scenes = section.dataset.carrossel === 'cenas';
    const speed = scenes ? 0.9 : 1.1;          // pixels por quadro (a 60 quadros por segundo)
    let offset = 0, width = 0, previous = 0, rafId = 0;
    let visible = false, hovered = false, resumeAt = 0;
    let pointerId = null, startX = 0, startY = 0, lastX = 0, dragging = false, decided = false;
    let glide = null; // animação curta das setas

    // Duplica os slides para o movimento ser contínuo.
    slides.forEach(slide => {
      const copy = slide.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.querySelectorAll('img').forEach(img => { img.loading = 'lazy'; img.alt = ''; });
      track.append(copy);
    });

    const measure = () => {
      width = track.scrollWidth / 2 || slides.reduce((s, el) => s + el.offsetWidth, 0);
    };
    const paint = () => {
      if (!width) return;
      offset = ((offset % width) + width) % width;
      track.style.transform = `translate3d(${-Math.round(offset * 2) / 2}px,0,0)`;
    };
    const slideWidth = () => slides[0].offsetWidth || viewport.clientWidth;
    const pauseFor = ms => { resumeAt = performance.now() + ms; };

    const step = dir => {
      glide = { from: offset, to: offset + dir * slideWidth(), start: performance.now(), dur: 380 };
      pauseFor(2500); start();
    };
    section.querySelector('[aria-label="Imagem anterior"]')?.addEventListener('click', () => step(-1));
    section.querySelector('[aria-label="Próxima imagem"]')?.addEventListener('click', () => step(1));
    viewport.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
    });

    // Arrastar: decide se o gesto é para o lado (carrossel) ou para cima/baixo (rolar a página).
    viewport.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointerId = e.pointerId; startX = lastX = e.clientX; startY = e.clientY;
      decided = e.pointerType === 'mouse'; dragging = decided; glide = null;
      if (dragging) { viewport.setPointerCapture(e.pointerId); viewport.style.cursor = 'grabbing'; }
    });
    viewport.addEventListener('pointermove', e => {
      if (e.pointerId !== pointerId) return;
      if (!decided) {
        const dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
        if (dx < 6 && dy < 6) return;
        decided = true;
        if (dx > dy) { dragging = true; lastX = e.clientX; }
        else { pointerId = null; return; }
      }
      if (!dragging) return;
      offset += lastX - e.clientX; lastX = e.clientX; paint();
    }, { passive: true });
    const endDrag = () => {
      if (dragging) pauseFor(1200);
      dragging = false; pointerId = null; viewport.style.cursor = 'grab';
    };
    ['pointerup', 'pointercancel'].forEach(n => viewport.addEventListener(n, endDrag, { passive: true }));
    // Evita que o toque horizontal role a página para o lado no iPhone.
    viewport.addEventListener('touchmove', e => { if (dragging && e.cancelable) e.preventDefault(); }, { passive: false });
    viewport.addEventListener('dragstart', e => e.preventDefault());
    viewport.addEventListener('mouseenter', () => { hovered = true; });
    viewport.addEventListener('mouseleave', () => { hovered = false; });
    viewport.style.cursor = 'grab';

    const frame = now => {
      rafId = 0;
      const elapsed = previous ? Math.min(now - previous, 50) : 0;
      previous = now;
      if (glide) {
        const t = Math.min(1, (now - glide.start) / glide.dur), ease = 1 - Math.pow(1 - t, 3);
        offset = glide.from + (glide.to - glide.from) * ease; paint();
        if (t >= 1) glide = null;
      } else {
        const paused = dragging || reducedMotion.matches || (scenes && hovered) || now < resumeAt;
        if (!paused) { offset += speed * elapsed / (1000 / 60); paint(); }
      }
      if (visible && !document.hidden) rafId = requestAnimationFrame(frame);
    };
    const start = () => { if (!rafId && visible && !document.hidden) { previous = 0; rafId = requestAnimationFrame(frame); } };
    const stop = () => { if (rafId) cancelAnimationFrame(rafId); rafId = 0; };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[0].isIntersecting;
        visible ? start() : stop();
      }, { rootMargin: '150px 0px' }).observe(viewport);
    } else { visible = true; }
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

    let resizeTimer = 0;
    const onResize = () => { cancelAnimationFrame(resizeTimer); resizeTimer = requestAnimationFrame(() => { measure(); paint(); }); };
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(onResize); ro.observe(viewport); ro.observe(slides[0]); }
    else window.addEventListener('resize', onResize, { passive: true });
    track.querySelectorAll('img').forEach(img => { if (!img.complete) img.addEventListener('load', onResize, { once: true }); });

    measure(); paint(); start();
  });
})();
