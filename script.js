/* Interações da página, sem bibliotecas nem instalação. */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Barra de oferta com a data de hoje no horário de Brasília.
  const oferta = document.querySelector('[data-oferta]');
  const updateDate = () => {
    const date = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric'
    }).format(new Date());
    if (oferta) oferta.textContent = `OFERTA DISPONÍVEL HOJE · ${date}`;
  };
  updateDate();
  setInterval(updateDate, 60000);

  // Botões "QUERO MEUS TRAÇADOS" levam até os planos.
  document.querySelectorAll('[data-planos]').forEach(button => {
    button.addEventListener('click', () => {
      document.getElementById('pricing').scrollIntoView({
        behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start'
      });
    });
  });

  // Perguntas frequentes: uma resposta aberta por vez.
  const questions = [...document.querySelectorAll('[data-pergunta]')];
  const setQuestion = (button, open) => {
    const card = button.closest('[data-faq]');
    button.setAttribute('aria-expanded', String(open));
    card.querySelector('[data-resposta]').hidden = !open;
    card.style.boxShadow = `0 ${open ? '8px 25px' : '2px 10px'} hsl(var(--lp-dark) / ${open ? 0.12 : 0.06})`;
    const badge = button.lastElementChild;
    badge.style.backgroundColor = open ? 'hsl(var(--lp-lime))' : 'hsl(var(--lp-accent) / 0.1)';
    const svg = badge.querySelector('svg');
    svg.style.color = open ? 'hsl(var(--lp-black))' : 'hsl(var(--lp-accent))';
    svg.innerHTML = '<path d="M5 12h14"></path>' + (open ? '' : '<path d="M12 5v14"></path>');
  };
  questions.forEach(button => button.addEventListener('click', () => {
    const shouldOpen = button.getAttribute('aria-expanded') !== 'true';
    questions.forEach(q => setQuestion(q, q === button && shouldOpen));
  }));

  // Carrosséis que andam sozinhos, sem parar, e aceitam arrastar, setas e teclado.
  document.querySelectorAll('[data-carrossel]').forEach(section => {
    const viewport = section.querySelector('[data-janela]');
    const track = viewport.firstElementChild;
    const slides = [...track.children];
    const scenes = section.dataset.carrossel === 'cenas';
    const speed = scenes ? 1 : 1.2;            // pixels por quadro (60 por segundo)
    let offset = 0, width = 0, dragging = false, pointerX = 0, hovered = false, previous = 0;

    // Duplica os slides para o movimento ser contínuo.
    slides.forEach(slide => {
      const copy = slide.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track.append(copy);
    });

    const measure = () => { width = slides.reduce((s, el) => s + el.getBoundingClientRect().width, 0); };
    const paint = () => {
      if (!width) return;
      offset = ((offset % width) + width) % width;
      track.style.transform = `translate3d(${-offset}px, 0, 0)`;
    };
    const step = dir => { offset += dir * (slides[0].getBoundingClientRect().width || 0); paint(); };

    section.querySelector('[aria-label="Imagem anterior"]')?.addEventListener('click', () => step(-1));
    section.querySelector('[aria-label="Próxima imagem"]')?.addEventListener('click', () => step(1));
    viewport.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
    });

    viewport.style.touchAction = 'pan-y';
    viewport.style.cursor = 'grab';
    viewport.addEventListener('pointerdown', e => {
      dragging = true; pointerX = e.clientX; viewport.setPointerCapture(e.pointerId); viewport.style.cursor = 'grabbing';
    });
    viewport.addEventListener('pointermove', e => {
      if (!dragging) return;
      offset += pointerX - e.clientX; pointerX = e.clientX; paint();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n =>
      viewport.addEventListener(n, () => { dragging = false; viewport.style.cursor = 'grab'; }));
    viewport.querySelectorAll('img').forEach(img => img.addEventListener('dragstart', e => e.preventDefault()));
    viewport.addEventListener('mouseenter', () => { hovered = true; });
    viewport.addEventListener('mouseleave', () => { hovered = false; });

    const frame = now => {
      const elapsed = previous ? Math.min(now - previous, 40) : 0;
      previous = now;
      const paused = dragging || document.hidden || reducedMotion.matches || (scenes && hovered);
      if (!paused) { offset += speed * elapsed / (1000 / 60); paint(); }
      requestAnimationFrame(frame);
    };
    new ResizeObserver(() => { measure(); paint(); }).observe(viewport);
    measure(); paint(); requestAnimationFrame(frame);
  });
})();
