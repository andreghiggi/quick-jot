/* Synchronous presentation bootstrap; never used for authorization or module selection. */
(function () {
  var key = 'comandatech_tab_brand';
  var brands = {
    restaurant: {
      title: 'ComandaTech - Software para Restaurantes',
      description: 'ComandaTech - Software simples e eficiente para gerenciar pedidos do seu restaurante. Controle pedidos, acompanhe o status e aumente suas vendas.',
      favicon: '/favicon.png',
      color: '#E63946'
    },
    floricultura: {
      title: 'ComandaTech - Software para Floriculturas',
      description: 'ComandaTech - Software simples e eficiente para gerenciar pedidos da sua floricultura. Controle pedidos, acompanhe o status e aumente suas vendas.',
      favicon: '/favicon-florist.png',
      color: '#023c1a'
    },
    varejo: {
      title: 'ComandaTech - Gestão Inteligente',
      description: 'ComandaTech - Gestão inteligente para o seu comércio. Venda no caixa e controle estoque, financeiro e notas fiscais em um só lugar.',
      favicon: '/favicon-varejo.png',
      color: '#C2010E'
    }
  };
  /* Accepts a profile name; `true` keeps the earlier florist-only contract. */
  function normalize(profile) {
    if (profile === true) return 'floricultura';
    return profile === 'floricultura' || profile === 'varejo' ? profile : 'restaurant';
  }
  function clear() {
    try { window.sessionStorage.removeItem(key); } catch (_) {}
  }
  function read() {
    try {
      var value = JSON.parse(window.sessionStorage.getItem(key));
      if (!(value && typeof value.companyId === 'string' && value.companyId &&
        typeof value.path === 'string')) return null;
      // Hints written before profiles existed were florist-only.
      return {
        companyId: value.companyId,
        path: value.path,
        profile: value.profile === 'varejo' ? 'varejo' : 'floricultura'
      };
    } catch (_) { return null; }
  }
  function remember(companyId, profile) {
    try {
      window.sessionStorage.setItem(key, JSON.stringify({
        companyId: companyId,
        path: window.location.pathname + window.location.search,
        profile: normalize(profile === undefined ? true : profile)
      }));
    } catch (_) {}
  }
  function apply(profile) {
    var brand = brands[normalize(profile)];
    document.title = brand.title;
    var favicon = document.querySelector('link[rel~="icon"]');
    if (!favicon) {
      favicon = document.createElement('link');
      favicon.rel = 'icon';
      document.head.appendChild(favicon);
    }
    favicon.type = 'image/png';
    favicon.href = brand.favicon;
    [['description', brand.description], ['theme-color', brand.color]].forEach(function (entry) {
      var meta = document.querySelector('meta[name="' + entry[0] + '"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = entry[0];
        document.head.appendChild(meta);
      }
      meta.content = entry[1];
    });
  }
  /* Profile named by the access link itself, or null. */
  function linkProfile() {
    var pathname = window.location.pathname;
    if (pathname === '/floricultura' || pathname === '/varejo') return pathname.slice(1);
    if (pathname !== '/auth') return null;
    var perfil = new URLSearchParams(window.location.search).get('perfil');
    return perfil === 'floricultura' || perfil === 'varejo' ? perfil : null;
  }
  function initialProfile() {
    var fromLink = linkProfile();
    if (fromLink) { clear(); return fromLink; }
    // Neutral login and unrelated routes never inherit the previous company brand.
    if (window.location.pathname === '/auth') { clear(); return 'restaurant'; }
    var saved = read();
    return saved && saved.path === window.location.pathname + window.location.search
      ? saved.profile : 'restaurant';
  }
  function initialIsFlorist() { return initialProfile() === 'floricultura'; }
  window.ComandaTechBranding = {
    apply: apply, remember: remember, clear: clear, read: read,
    initialProfile: initialProfile, initialIsFlorist: initialIsFlorist
  };
  apply(initialProfile());
})();
