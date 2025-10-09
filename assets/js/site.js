(function() {
  const STATE = { data: null };

  async function loadData() {
    try {
      const res = await fetch('/content/site.json', { cache: 'no-cache' });
      STATE.data = await res.json();
    } catch (err) {
      console.error('Failed to load site content', err);
      STATE.data = {};
    }
  }

  function setSEO(pageTitle, description, urlPath) {
    const siteName = (STATE.data?.site?.name ?? 'Portfolio');
    const title = pageTitle ? `${pageTitle} — ${siteName}` : `${siteName}`;
    const desc = description || STATE.data?.site?.description || '';
    const siteUrl = STATE.data?.site?.siteUrl || window.location.origin;
    const url = urlPath ? `${siteUrl}${urlPath}` : siteUrl;

    document.title = title;

    setMeta('name', 'description', desc);
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:card', 'summary_large_image');

    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  function setMeta(attr, key, value) {
    let meta = document.querySelector(`meta[${attr}="${key}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(attr, key);
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', value);
  }

  function renderHeaderFooter() {
    const current = getCurrentPageKey();
    const navLinks = [
      { href: '/index.html', key: 'home', label: 'Home' },
      { href: '/about.html', key: 'about', label: 'About' },
      { href: '/projects.html', key: 'projects', label: 'Projects' },
      { href: '/process.html', key: 'process', label: 'Process' },
      { href: '/skills.html', key: 'skills', label: 'Skills' },
      { href: '/education.html', key: 'education', label: 'Education' },
      { href: '/certifications.html', key: 'certifications', label: 'Certifications' }
    ];
    const siteName = STATE.data?.site?.name || 'Portfolio';

    const headerEl = document.getElementById('site-header');
    if (headerEl) {
      headerEl.innerHTML = `
        <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur">
          <div class="mx-auto max-w-7xl px-6">
            <div class="flex h-16 items-center justify-between">
              <a href="/index.html" class="text-lg font-semibold text-slate-900">${escapeHtml(siteName)}</a>
              <nav class="hidden gap-6 md:flex">
                ${navLinks.map(l => `
                  <a href="${l.href}" class="text-sm font-medium ${current === l.key ? 'text-sky-600' : 'text-slate-700 hover:text-slate-900'}">${l.label}</a>
                `).join('')}
              </nav>
              <div class="md:hidden">
                <button id="nav-toggle" class="inline-flex items-center rounded-md border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-50">Menu</button>
              </div>
            </div>
            <div id="mobile-menu" class="md:hidden hidden border-t border-slate-200 py-3">
              <nav class="grid gap-2">
                ${navLinks.map(l => `
                  <a href="${l.href}" class="text-sm font-medium ${current === l.key ? 'text-sky-600' : 'text-slate-700 hover:text-slate-900'}">${l.label}</a>
                `).join('')}
              </nav>
            </div>
          </div>
        </header>
      `;
      const toggleBtn = document.getElementById('nav-toggle');
      const mobileMenu = document.getElementById('mobile-menu');
      if (toggleBtn && mobileMenu) {
        toggleBtn.addEventListener('click', () => {
          mobileMenu.classList.toggle('hidden');
        });
      }
    }

    const footerEl = document.getElementById('site-footer');
    if (footerEl) {
      const year = new Date().getFullYear();
      footerEl.innerHTML = `
        <footer class="mt-16 border-t border-slate-200">
          <div class="mx-auto max-w-7xl px-6 py-10">
            <div class="flex flex-col items-center justify-between gap-4 sm:flex-row">
              <p class="text-sm text-slate-500">© ${year} ${escapeHtml(siteName)}. All rights reserved.</p>
              <div class="flex items-center gap-4">
                ${renderSocialLinks()}
              </div>
            </div>
          </div>
        </footer>
      `;
    }
  }

  function initAnalytics() {
    const measurementId = STATE.data?.analytics?.measurementId;
    if (!measurementId) return;
    if (!window.dataLayer) {
      window.dataLayer = window.dataLayer || [];
      function gtag(){ window.dataLayer.push(arguments); }
      window.gtag = gtag;
      const gaScript = document.createElement('script');
      gaScript.async = true;
      gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
      document.head.appendChild(gaScript);
      gtag('js', new Date());
      gtag('config', measurementId);
    }
  }

  function injectSchema() {
    const site = STATE.data?.site || {};
    const social = STATE.data?.social || {};
    const url = site.siteUrl || window.location.origin;
    const sameAs = [social.github, social.linkedin].filter(Boolean);

    const schemas = [];
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: site.name || 'Portfolio Owner',
      url,
      jobTitle: STATE.data?.site?.title || 'Data Scientist',
      sameAs
    });

    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: site.name || 'Portfolio',
      url,
      description: site.description || ''
    });

    if (getCurrentPageKey() === 'projects' && Array.isArray(STATE.data?.projects)) {
      STATE.data.projects.slice(0, 12).forEach(p => {
        schemas.push({
          '@context': 'https://schema.org',
          '@type': 'SoftwareSourceCode',
          name: p.title,
          description: p.description,
          codeRepository: p.repoUrl,
          programmingLanguage: (p.techStack && p.techStack[0]) || 'Python'
        });
      });
    }

    schemas.forEach(obj => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(obj);
      document.head.appendChild(script);
    });
  }

  function getCurrentPageKey() {
    const key = document.body.dataset.page;
    if (key) return key;
    const path = window.location.pathname;
    if (path.endsWith('/index.html') || path === '/' ) return 'home';
    if (path.endsWith('/about.html')) return 'about';
    if (path.endsWith('/projects.html')) return 'projects';
    if (path.endsWith('/process.html')) return 'process';
    if (path.endsWith('/skills.html')) return 'skills';
    if (path.endsWith('/education.html')) return 'education';
    if (path.endsWith('/certifications.html')) return 'certifications';
    return 'home';
  }

  function renderHome() {
    const data = STATE.data;
    const nameEl = document.getElementById('hero-name');
    const titleEl = document.getElementById('hero-title');
    const introEl = document.getElementById('hero-intro');
    const resumeEl = document.getElementById('resume-link');
    const socialsEl = document.getElementById('social-links');
    const featuredEl = document.getElementById('projects-list');

    if (nameEl) nameEl.textContent = data?.site?.name || 'Your Name';
    if (titleEl) titleEl.textContent = data?.hero?.tagline || data?.site?.title || 'Data Scientist';
    if (introEl) introEl.textContent = data?.about?.summary || data?.hero?.intro || '';
    if (resumeEl && data?.hero?.resumeUrl) resumeEl.setAttribute('href', data.hero.resumeUrl);
    if (socialsEl) socialsEl.innerHTML = renderSocialLinks();

    if (featuredEl && Array.isArray(data?.projects)) {
      const top3 = data.projects.slice(0, 3);
      featuredEl.innerHTML = top3.map(p => `
        <article class="group rounded-xl border border-slate-200 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h3 class="text-lg font-semibold text-slate-900">${escapeHtml(p.title)}</h3>
              <p class="mt-1 text-sm text-slate-600">${escapeHtml(p.description)}</p>
            </div>
            <a href="${p.repoUrl}" target="_blank" rel="noopener" class="text-sky-700 hover:underline">Repo →</a>
          </div>
          <div class="mt-4 flex flex-wrap gap-2">
            ${(p.techStack || []).map(t => `<span class="inline-flex items-center rounded-md bg-sky-50 px-2.5 py-1 text-xs text-sky-700">${escapeHtml(t)}</span>`).join('')}
          </div>
        </article>
      `).join('');
    }

    setSEO('Home', data?.site?.description, '/');
  }

  function renderAbout() {
    const data = STATE.data;
    const summaryEl = document.getElementById('about-summary');
    if (summaryEl) summaryEl.textContent = data?.about?.summary || '';

    const toolsEl = document.getElementById('tools-list');
    if (toolsEl && data?.skills) {
      toolsEl.innerHTML = Object.entries(data.skills).map(([cat, items]) => `
        <div>
          <h3 class="mb-2 text-sm font-semibold text-slate-700">${escapeHtml(cat)}</h3>
          <div class="flex flex-wrap gap-2">
            ${items.map(i => `<span class="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-700">${escapeHtml(i)}</span>`).join('')}
          </div>
        </div>
      `).join('');
    }

    const siteTechEl = document.getElementById('site-tech');
    if (siteTechEl) {
      const tech = data?.siteTechStack || ['HTML5', 'Tailwind CSS', 'JavaScript', 'GitHub Pages'];
      siteTechEl.innerHTML = tech.map(t => `<span class="inline-flex items-center rounded-md bg-sky-50 px-2.5 py-1 text-xs text-sky-700">${escapeHtml(t)}</span>`).join('');
    }

    setSEO('About', data?.about?.summary, '/about.html');
  }

  function renderProjects() {
    const data = STATE.data;
    const listEl = document.getElementById('projects-list');
    if (!listEl) return;

    const items = (data?.projects || []).map(p => `
      <article class="group rounded-xl border border-slate-200 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow">
        <div class="flex items-start justify-between gap-4">
          <div>
            <h3 class="text-lg font-semibold text-slate-900">${escapeHtml(p.title)}</h3>
            <p class="mt-1 text-sm text-slate-600">${escapeHtml(p.description)}</p>
          </div>
          <a href="${p.repoUrl}" target="_blank" rel="noopener" class="text-sky-700 hover:underline">Repo →</a>
        </div>
        <div class="mt-4 flex flex-wrap gap-2">
          ${(p.techStack || []).map(t => `<span class="inline-flex items-center rounded-md bg-sky-50 px-2.5 py-1 text-xs text-sky-700">${escapeHtml(t)}</span>`).join('')}
        </div>
        ${Array.isArray(p.metrics) && p.metrics.length ? `<ul class="mt-4 list-disc pl-5 text-sm text-slate-600">${p.metrics.map(m => `<li>${escapeHtml(m)}</li>`).join('')}</ul>` : ''}
      </article>
    `).join('');

    listEl.innerHTML = items;
    setSEO('Projects', 'Selected data science projects and case studies', '/projects.html');
  }

  function renderEducation() {
    const data = STATE.data;
    const listEl = document.getElementById('education-list');
    if (!listEl) return;

    listEl.innerHTML = (data?.education || []).map(e => `
      <div class="rounded-xl border border-slate-200 p-5">
        <h3 class="text-base font-semibold text-slate-900">${escapeHtml(e.degree)}</h3>
        <p class="text-sm text-slate-600">${escapeHtml(e.institution)} • ${escapeHtml(e.location || '')}</p>
        <p class="mt-1 text-xs text-slate-500">${escapeHtml(e.dateRange || '')}</p>
        ${Array.isArray(e.coursework) && e.coursework.length ? `<p class="mt-3 text-sm text-slate-700"><span class="font-medium">Coursework:</span> ${e.coursework.map(escapeHtml).join(', ')}</p>` : ''}
      </div>
    `).join('');

    setSEO('Education', 'Academic background and relevant coursework', '/education.html');
  }

  function renderCertifications() {
    const data = STATE.data;
    const listEl = document.getElementById('certifications-list');
    if (!listEl) return;

    if (!data?.certifications?.length) {
      listEl.innerHTML = `<p class="text-slate-600">Add your certifications in <code>content/site.json</code>.</p>`;
      return setSEO('Certifications', 'Professional certifications and licenses', '/certifications.html');
    }

    listEl.innerHTML = data.certifications.map(c => `
      <div class="flex items-start gap-4 rounded-xl border border-slate-200 p-5">
        ${c.logoUrl ? `<img alt="${escapeHtml(c.issuer || c.name)} logo" src="${c.logoUrl}" class="h-10 w-10 rounded bg-white object-contain ring-1 ring-slate-200"/>` : ''}
        <div>
          <h3 class="text-base font-semibold text-slate-900">${escapeHtml(c.name)}</h3>
          <p class="text-sm text-slate-600">${escapeHtml(c.issuer)} • ${escapeHtml(c.issueDate || '')}</p>
          ${c.credentialUrl ? `<a class=\"mt-2 inline-flex text-sm text-sky-700 hover:underline\" target=\"_blank\" rel=\"noopener\" href=\"${c.credentialUrl}\">Verify credential →</a>` : ''}
        </div>
      </div>
    `).join('');

    setSEO('Certifications', 'Professional certifications and licenses', '/certifications.html');
  }

  function renderSkills() {
    const data = STATE.data;
    const tableEl = document.getElementById('skills-table');
    const gridEl = document.getElementById('skills-grid');
    const entries = Object.entries(data?.skills || {});
    if (tableEl) {
      tableEl.innerHTML = `
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-slate-200">
            <thead class="bg-slate-50">
              <tr>
                <th class="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">Category</th>
                <th class="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">Skills & Tools</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 bg-white">
              ${entries.map(([cat, items]) => `
                <tr>
                  <td class="whitespace-nowrap px-4 py-3 text-sm font-medium text-slate-800">${escapeHtml(cat)}</td>
                  <td class="px-4 py-3 text-sm text-slate-700">${items.map(escapeHtml).join(', ')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (gridEl) {
      gridEl.innerHTML = entries.map(([cat, items]) => `
        <section class="rounded-xl border border-slate-200 p-5">
          <h3 class="mb-3 text-sm font-semibold text-slate-700">${escapeHtml(cat)}</h3>
          <div class="flex flex-wrap gap-2">
            ${items.map(i => `<span class="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-700">${escapeHtml(i)}</span>`).join('')}
          </div>
        </section>
      `).join('');
    }

    setSEO('Skills', 'Technical skills, tools, and platforms', '/skills.html');
  }

  function renderProcess() {
    const steps = STATE.data?.processSteps || [];
    const stepsEl = document.getElementById('process-steps');
    if (!stepsEl) return;

    stepsEl.innerHTML = steps.map((s, idx) => `
      <div class="relative flex items-start gap-4">
        <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-700">${idx + 1}</div>
        <div>
          <h4 class="font-semibold text-slate-900">${escapeHtml(s.name)}</h4>
          <p class="text-sm text-slate-600">${escapeHtml(s.detail || '')}</p>
        </div>
      </div>
    `).join('');

    setSEO('Process', 'My end‑to‑end data science workflow', '/process.html');
  }

  function renderSocialLinks() {
    const gh = STATE.data?.social?.github;
    const li = STATE.data?.social?.linkedin;
    return `
      ${gh ? `<a aria-label="GitHub" target="_blank" rel="noopener" href="${gh}" class="text-slate-600 hover:text-slate-900">${svgGithub()}</a>` : ''}
      ${li ? `<a aria-label="LinkedIn" target="_blank" rel="noopener" href="${li}" class="text-slate-600 hover:text-slate-900">${svgLinkedIn()}</a>` : ''}
    `;
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function svgGithub() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="h-5 w-5"><path d="M12 .5A11.5 11.5 0 0 0 .5 12.35c0 5.25 3.44 9.7 8.2 11.28.6.1.82-.27.82-.58v-2.1c-3.34.74-4.04-1.63-4.04-1.63-.55-1.42-1.35-1.8-1.35-1.8-1.1-.77.08-.76.08-.76 1.22.09 1.86 1.27 1.86 1.27 1.08 1.9 2.83 1.35 3.52 1.03.11-.79.42-1.35.76-1.66-2.67-.31-5.47-1.4-5.47-6.24 0-1.38.46-2.5 1.25-3.38-.13-.31-.54-1.57.12-3.27 0 0 1.01-.33 3.3 1.29.97-.27 2.01-.4 3.04-.4s2.07.13 3.04.4c2.3-1.62 3.3-1.29 3.3-1.29.66 1.7.25 2.96.12 3.27.78.88 1.24 2 1.24 3.38 0 4.86-2.81 5.92-5.49 6.23.43.37.8 1.1.8 2.23v3.3c0 .32.21.69.83.58a11.51 11.51 0 0 0 8.19-11.27A11.5 11.5 0 0 0 12 .5Z"/></svg>`;
  }

  function svgLinkedIn() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="h-5 w-5"><path d="M4.98 3.5C4.98 4.88 3.86 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8.5h4V23h-4V8.5zM8.5 8.5h3.8v2h.05c.53-1 1.82-2 3.75-2 4 0 4.75 2.6 4.75 6V23h-4v-6.5c0-1.55-.03-3.55-2.17-3.55-2.17 0-2.5 1.7-2.5 3.45V23h-4V8.5z"/></svg>`;
  }

  function route() {
    const key = getCurrentPageKey();
    switch (key) {
      case 'home': return renderHome();
      case 'about': return renderAbout();
      case 'projects': return renderProjects();
      case 'education': return renderEducation();
      case 'certifications': return renderCertifications();
      case 'process': return renderProcess();
      case 'skills': return renderSkills();
      default: return renderHome();
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    await loadData();
    renderHeaderFooter();
    initAnalytics();
    injectSchema();
    route();
  });
})();
