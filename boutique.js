/* Boutique Eetee — panier Shopify (Buy Button) intégré au site.
   EeteeShop.collection(noeud)        → toute la collection « Tirages »
   EeteeShop.produit(noeud, handle)   → choix du format + ajout au panier pour une œuvre
   Le panier est commun à toutes les pages ; le paiement se fait sur la page sécurisée Shopify. */
(function () {
  var DOMAINE = 'ipiep4-mh.myshopify.com';
  var JETON = 'd0158cabbdd91370e4a402a35e9844a8';
  var COLLECTION = '718052884857';
  var SDK = 'https://sdks.shopifycdn.com/buy-button/latest/buy-button-storefront.min.js';

  var en = function () { return document.documentElement.lang === 'en'; };
  var T = function () {
    return en()
      ? { ajouter: 'Add to cart', epuise: 'Sold out', indispo: 'Unavailable', panier: 'Cart', total: 'Subtotal',
          payer: 'Checkout', vide: 'Your cart is empty', note: 'Shipping calculated at checkout', suite: 'More prints' }
      : { ajouter: 'Ajouter au panier', epuise: 'Épuisé', indispo: 'Indisponible', panier: 'Panier', total: 'Sous-total',
          payer: 'Commander', vide: 'Votre panier est vide', note: 'Livraison calculée à l’étape suivante', suite: 'Plus de tirages' };
  };

  var OR = '#b07d1a', ENCRE = '#2b2117';
  var police = { 'font-family': 'Jost, system-ui, sans-serif' };
  var titrePolice = { 'font-family': '"Cormorant Garamond", Georgia, serif', 'font-style': 'italic', 'font-weight': '400' };
  var bouton = function (clair) {
    return {
      'font-family': 'Jost, system-ui, sans-serif', 'font-size': '13px', 'letter-spacing': '0.18em', 'text-transform': 'uppercase',
      'padding-top': '14px', 'padding-bottom': '14px', 'border-radius': '999px',
      'background-color': clair ? 'transparent' : OR, color: clair ? '#f2cf6b' : '#fff',
      border: clair ? '1px solid #f2cf6b' : 'none',
      ':hover': { 'background-color': clair ? 'rgba(242,207,107,.12)' : '#8f6512', color: clair ? '#f2cf6b' : '#fff' },
      ':focus': { 'background-color': clair ? 'rgba(242,207,107,.12)' : '#8f6512' }
    };
  };

  /* Sélecteur de format en verre liquide : translucide, reflet, bords ronds */
  /* Sélecteur de format en verre liquide : translucide, reflet, bords ronds */
  var BLEU = '#13284a', CREME = '#f5efe2';
  var bulle = function () {
    return { 'font-size': '14px', color: CREME, 'border-radius': '999px',
      '-webkit-appearance': 'none', appearance: 'none',
      border: '1px solid rgba(255,255,255,0.32)',
      'background-color': 'rgba(255,255,255,0.10)',
      'background-image': 'linear-gradient(180deg,rgba(255,255,255,0.22) 0%,rgba(255,255,255,0.04) 55%,rgba(242,207,107,0.10) 100%)',
      'box-shadow': 'inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -1px 2px rgba(0,0,0,0.25), 0 6px 18px rgba(0,0,0,0.30)',
      '-webkit-backdrop-filter': 'blur(14px) saturate(160%)', 'backdrop-filter': 'blur(14px) saturate(160%)',
      'padding-left': '20px', 'padding-right': '40px', height: '46px', 'line-height': '46px' };
  };

  function optionsCommunes(t) {
    return {
      cart: {
        styles: { button: bouton(false), title: titrePolice, header: police, lineItems: police, subtotalText: police, subtotal: police,
          notice: police, currency: police, close: { color: ENCRE }, empty: police, noteDescription: police },
        text: { title: t.panier, total: t.total, button: t.payer, empty: t.vide, notice: t.note },
        popup: false
      },
      toggle: {
        styles: { toggle: { 'background-color': OR, ':hover': { 'background-color': '#8f6512' }, ':focus': { 'background-color': '#8f6512' } },
          count: { 'font-family': 'Jost, system-ui, sans-serif', 'font-size': '14px' } }
      },
      lineItem: { styles: { itemTitle: police, variantTitle: police, price: police, quantity: police } }
    };
  }

  /* Fond de chaque carte accordé à l'œuvre : teinte sombre choisie pour la faire ressortir */
  var COULEURS = {"Pietà": "#13284a", "Le Bon Air": "#3b2a1c", "Nudibranchia Fatalis": "#3b2a1c", "Pensée Rosée": "#0f3b40", "Âme Libérée": "#3b2a1c", "Light Struck": "#1d3a2a", "How Many Trees?": "#0f3b40", "Liquid Skull": "#1d3a2a", "Death is Life": "#1d3a2a", "Étoile Bleue": "#4a1a24", "Réflexion sur la Mort": "#13284a", "Lava Gaze": "#1d3a2a", "Wondering Wanderer": "#13284a", "Dragon Slayer": "#13284a", "Weird Waters": "#13284a", "Lava Lamp — Experiment 17": "#13284a", "Dégradé Rouillé — Experiment 45": "#13284a", "Pour on Pour — Experiment 47": "#13284a", "Éclatement": "#13284a", "Symétrie": "#0f3b40", "Sortir du Cadre en Seigneur": "#0f3b40", "Underground Stroll": "#1d3a2a", "Capillarité": "#0f3b40", "Textural Forest": "#0f3b40", "Violessence Dorée — Experiment 22": "#0f3b40", "Effervescence Dorée — Experiment 53": "#13284a", "Divine Crust — Experiment 87": "#0f3b40", "Fine Flow — Experiment 54": "#0f3b40", "Mossy Feel — Experiment 62": "#13284a", "Percées Obscures — Experiment 60": "#0f3b40", "Tricorne": "#1d3a2a", "Donkey Digging": "#1d3a2a", "Épi Fleuri et Mèches Serpentines — Offrande": "#1d3a2a", "Chaperon Rouge": "#13284a", "À Cœur Ouvert": "#1d3a2a", "Impermanence": "#13284a", "Homunculus": "#1d3a2a", "Perpetual Shedding": "#1d3a2a", "Dissection": "#13284a", "Promenade Luminescente": "#1d3a2a", "Fluorescent Cave": "#3b2a1c", "Nebulous Orb": "#0f3b40", "Floraison du Lien": "#1d3a2a", "Jaw Drop": "#3b2a1c", "Hubris": "#3b2a1c", "Phallus et Fleur — Experiment 86bis · Black Édition": "#0f3b40", "Strata — Experiment 82": "#1d3a2a", "Mycélium et Sénescence — Experiment 76": "#0f3b40", "Jelly Nebula — Experiment 66": "#0f3b40", "Tanin Calcaire — Experiment 1": "#1d3a2a", "Light Cells — Experiment 15": "#0f3b40", "Pigmentary Waves — Experiment 44": "#13284a", "Halo — Experiment 36": "#0f3b40", "Plastic Vice — Experiment 43": "#13284a", "Le Phœnix Vert": "#0f3b40", "Joie Vive": "#0f3b40", "Pyrolyse": "#1d3a2a", "La Gardienne des Braises": "#1d3a2a", "Elevated Arousal": "#1d3a2a", "Fruit Inconnu": "#1d3a2a", "Aurora Mineralis — Experiment 61": "#0f3b40", "Mouldy Mounts — Experiment 73": "#1d3a2a", "Horizon Absent — Experiment 58": "#0f3b40", "What is Left of France? — Experiment 78": "#13284a", "Odd Bulb": "#0f3b40", "Riz — Experiment 90": "#13284a", "Paint Drops": "#0f3b40", "Red Sea": "#0f3b40", "The Witch": "#13284a", "Lost Experiment": "#0f3b40", "Dusk Dip": "#1d3a2a", "Moon Rain — Experiment 41": "#1d3a2a", "Moisissure Murale — Experiment 31": "#1d3a2a", "Gouttes Ambrées — Experiment 27": "#13284a", "Écailles — Experiment 28": "#3b2a1c", "Phallus et Fleur — Experiment 86 · White Édition": "#13284a", "Bubbles — Experiment 85": "#0f3b40", "Distant Flora": "#13284a", "Nymphe Quadridextre": "#1d3a2a", "Abyssal Rise": "#13284a", "Traversée": "#13284a", "Vases en Valse, Sauvage Germination — à la racine, dans sa secrète splendeur, gît la Lumière": "#13284a", "Elle est l’Amphore aux Fins Ornements en Laquelle je Verse ma Poésie": "#13284a", "La Couronne Silencieuse chante la fleur tombée": "#13284a", "Griffon": "#13284a", "Pansée d’une Autre Contrée": "#13284a", "Dos Nu": "#13284a", "Ouïe Fleurie": "#3b2a1c", "Cuir Taché — Experiment 89": "#0f3b40", "Le Phœnix et le Serpent": "#3b2a1c", "Émail Taché — Experiment 29": "#0f3b40", "Headstand": "#3b2a1c", "Glossy Feel — Experiment 95": "#1d3a2a", "Cheveux Vivants": "#3b2a1c", "Surfboard 1": "#3b2a1c", "Fleur Dorée à l’Heure Bleutée": "#3b2a1c", "Blissful Abyss": "#3b2a1c", "Fungal Jellyfish": "#3b2a1c", "Ample Vent et Hampes Fleuries": "#3b2a1c", "Flamme Dansante": "#1d3a2a", "Sensualité": "#13284a", "Le Serpent et la Tempête": "#3b2a1c", "Bain Mystique": "#3b2a1c", "Vitamine C": "#4a1a24", "A Wild and Contemplative Ride upon the Back of Humility, Patience, Acceptance and Determination": "#13284a", "Blooming Despite the Blurry Horizon": "#13284a", "Sculptural Vase and Curious Petals": "#13284a", "Cultivating the Marvellous Amidst the Noise": "#13284a", "Flux Agissants — Experiment 7": "#4a1a24", "Mélange Impossible — Experiment 57": "#13284a", "Algae — Experiment 101": "#3a1f45", "Luminous Mess — Experiment 51": "#13284a", "Boiling Point — Experiment 35": "#3b2a1c", "Liquid Chrome — Experiment 30": "#4a1a24", "Couleurs Givrées — Experiment 93": "#3b2a1c", "Surfboard 2": "#0f3b40", "Braided Liana": "#3b2a1c", "Metallic Seabed — Experiment 75": "#13284a", "Par la Foi je Brave sans en Baver": "#13284a", "Buée Pastel — Experiment 96": "#13284a", "Selfie Madness": "#3b2a1c", "创造性 — Chuàngzàoxìng · Esprit Créateur": "#1d3a2a", "Magical Time": "#0f3b40", "The Taming Power of the Small": "#13284a", "Éclosion Occipitale": "#13284a", "Révérenciel": "#3b2a1c", "Oxyde de Rose": "#3b2a1c", "Flora Phantastica": "#3b2a1c", "Floraison Marine": "#3b2a1c", "La Métamorphose c’est pas tout Rose": "#3b2a1c", "The Heart of the Glaze — Experiment 94": "#13284a", "Dissolution": "#3b2a1c", "Totem Natural de Cabo Verde — N° 9": "#3b2a1c", "Totem Natural de Cabo Verde — N° 8": "#3b2a1c", "Totem Natural de Cabo Verde — N° 7": "#3b2a1c", "Totem Natural de Cabo Verde — N° 6": "#3b2a1c", "Totem Natural de Cabo Verde — N° 5": "#3b2a1c", "Totem Natural de Cabo Verde — N° 4": "#3b2a1c", "Totem Natural de Cabo Verde — N° 3": "#3b2a1c", "Totem Natural de Cabo Verde — N° 2": "#3b2a1c", "Totem Natural de Cabo Verde — N° 1": "#3b2a1c", "Splendor Formae": "#13284a", "Totem d’Automne": "#13284a", "What Blooms Doesn’t Ask Permission": "#13284a", "The Eye of the Heart becomes The Heart of Things": "#13284a", "Le Pouls de Lumière sous la Peau de la Terre": "#0f3b40", "Efflorescence": "#13284a", "Baie Bizarre": "#0f3b40", "Orbe Fine — Experiment 10": "#13284a", "Amaryllidacée Méconnue": "#0f3b40", "Strates et Traces — Experiment 72": "#0f3b40", "Her Scarf — Experiment 91": "#13284a", "Spilled — Experiment 21": "#13284a", "Rock Meets Petals — Experiment 104": "#13284a", "Bocal": "#3b2a1c", "Jellyfizz — Experiment 4": "#13284a", "Experiment 0 bis": "#0f3b40", "Acrylic Lichen — Experiment 97": "#0f3b40", "Experiment 0": "#1d3a2a", "Sédiments Pigmentaires — Experiment 20": "#0f3b40", "Bronzaï": "#13284a", "Colourful Blur — Experiment 25": "#0f3b40", "Primordial Light — Experiment 52": "#13284a", "La Forêt Blanche": "#1d3a2a", "Holographic Feel — Experiment 50": "#13284a", "Lave Flétrie — Experiment 81": "#0f3b40", "Flore Incendiaire sur Mer Crépusculaire": "#13284a", "Plume et Rosée — Experiment 79": "#0f3b40", "Diligence Sauvage": "#13284a", "Here Melt Distinctions": "#13284a", "Glande Pinéale": "#13284a", "Fungal Feel and Mycelial Ideal": "#13284a", "Gouttes Ensoleillées — Experiment 2": "#13284a", "Whole like the Hole that is the Hall of All": "#13284a", "Suture Dorée sur Xylème Fossile 2 — Experiment 102": "#13284a", "Feathered with Flames": "#13284a", "Suture Dorée sur Xylème Fossile 1 — Experiment 68": "#13284a", "The Benevolence of the Soil, the Rising of the Self": "#3a1f45", "Luminous Web — Experiment 24": "#13284a", "Wild Flower": "#13284a", "Seasoned and Blissful is the Seasonal Shift": "#13284a", "Stand Firm like the Warm-Hearted Blue Fern — Experiment 103": "#13284a", "Fonge Coralo-Végétale": "#0f3b40", "Humble Somme Biologique, Abîmée en Mer Rêvée": "#13284a", "Luisant Fil d’Or dans la Nuée": "#13284a", "Couronne Spiralée": "#13284a", "Au Jardin Couvert du Blanc Silence — Experiment 100": "#3a1f45", "Equus Igneus": "#3a1f45", "Resinous Surface — Experiment 69": "#13284a", "J’eus en votre Présence, une Absence": "#3b2a1c", "Divin Nuage": "#3b2a1c", "La Sage Lumière enlace, et plus rien ne lasse": "#13284a", "La plus Évidente des Danses est une Énigme": "#13284a", "Mineral Branching — Experiment 105": "#0f3b40", "Rose sans Épines": "#13284a"};
  function eclaircir(hex, k) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var f = function (c) { return Math.round(c + (255 - c) * k); };
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }
  function teindreCartes(doc) {
    var cartes = doc.querySelectorAll('.shopify-buy__product');
    for (var i = 0; i < cartes.length; i++) {
      var c = cartes[i], t = c.querySelector('.shopify-buy__product__title');
      if (!t || c.getAttribute('data-teinte')) continue;
      var hex = COULEURS[t.textContent.trim()] || BLEU;
      c.setAttribute('data-teinte', hex);
      c.style.backgroundColor = hex;
      c.style.backgroundImage = 'radial-gradient(120% 80% at 50% 0%,' + eclaircir(hex, 0.12) + ' 0%,' + hex + ' 60%,' + eclaircir(hex, -0.0) + ' 100%)';
      c.style.transition = 'background-color .6s ease';
    }
  }
  function teinter(noeud) {
    var essais = 0;
    (function guetter() {
      var f = noeud.querySelector('iframe'), doc = f && f.contentDocument;
      if (!doc || !doc.body) { if (essais++ < 80) setTimeout(guetter, 150); return; }
      teindreCartes(doc);
      new MutationObserver(function () { teindreCartes(doc); }).observe(doc.body, { childList: true, subtree: true });
      f.addEventListener('load', function () { setTimeout(function () { teinter(noeud); }, 100); });
    })();
  }

  var pret = null;
  function charger() {
    if (pret) return pret;
    pret = new Promise(function (ok, ko) {
      function init() {
        var client = ShopifyBuy.buildClient({ domain: DOMAINE, storefrontAccessToken: JETON, language: en() ? 'en' : 'fr' });
        ShopifyBuy.UI.onReady(client).then(ok, ko);
      }
      if (window.ShopifyBuy && window.ShopifyBuy.UI) return init();
      var s = document.createElement('script'); s.async = true; s.src = SDK; s.onload = init; s.onerror = ko;
      document.head.appendChild(s);
    });
    return pret;
  }

  function collection(noeud) {
    return charger().then(function (ui) {
      var t = T(), o = optionsCommunes(t);
      o.product = {
        contents: { img: true, title: true, price: true, options: true, button: true },
        styles: {
          product: { 'text-align': 'center', 'background-color': BLEU, 'background-image': 'radial-gradient(120% 80% at 50% 0%,#1f3d6b 0%,#13284a 60%,#0d1d37 100%)', 'border-radius': '28px',
            'padding': '18px 18px 22px', 'box-shadow': '0 14px 34px rgba(19,40,74,0.28), inset 0 1px 0 rgba(255,255,255,0.12)',
            'margin-bottom': '40px',
            '@media (min-width: 601px)': { 'max-width': 'calc(33.333% - 36px)', width: 'calc(33.333% - 36px)', 'margin-left': '36px', 'margin-bottom': '56px' } },
          title: Object.assign({ 'font-size': '20px', color: CREME }, titrePolice),
          price: Object.assign({ color: '#f2cf6b', 'font-size': '15px' }, police),
          compareAt: police, unitPrice: police,
          options: Object.assign({ color: CREME }, police), select: Object.assign(bulle(), police),
          selectIcon: { fill: '#f2cf6b' },
          button: bouton(false),
          img: { 'border-radius': '18px' }
        },
        text: { button: t.ajouter, outOfStock: t.epuise, unavailable: t.indispo }
      };
      o.option = { styles: { select: bulle(), selectIcon: { fill: '#f2cf6b' }, label: Object.assign({ color: CREME }, police) } };
      o.productSet = {
        styles: { products: { '@media (min-width: 601px)': { 'margin-left': '-36px' } }, paginationButton: bouton(false) },
        text: { nextPageButton: t.suite }
      };
      o.modalProduct = {
        contents: { img: false, imgWithCarousel: true, button: false, buttonWithQuantity: true },
        styles: { product: { '@media (min-width: 601px)': { 'max-width': '100%', 'margin-left': '0', 'margin-bottom': '0' } },
          title: titrePolice, price: police, select: police, button: bouton(false), description: police },
        text: { button: t.ajouter }
      };
      o.modal = { styles: { modal: { 'background-color': '#fbf8f1' } } };
      ui.createComponent('collection', { id: COLLECTION, node: noeud, moneyFormat: '%E2%82%AC%7B%7Bamount_with_comma_separator%7D%7D', options: o });
      teinter(noeud);
    });
  }

  function produit(noeud, handle) {
    noeud.innerHTML = '';
    var cible = document.createElement('div'); noeud.appendChild(cible);
    return charger().then(function (ui) {
      var t = T(), o = optionsCommunes(t);
      o.product = {
        contents: { img: false, title: false, price: true, options: true, button: true, description: false },
        styles: {
          product: { 'text-align': 'center', 'max-width': '360px', 'margin-left': 'auto', 'margin-right': 'auto' },
          price: Object.assign({ color: '#f5efe2', 'font-size': '16px' }, police),
          select: Object.assign(bulle(), police),
          selectIcon: { fill: '#f2cf6b' },
          button: bouton(true)
        },
        text: { button: t.ajouter, outOfStock: t.epuise, unavailable: t.indispo }
      };
      o.option = { styles: { select: bulle(), selectIcon: { fill: '#f2cf6b' }, label: Object.assign({ color: CREME }, police) } };
      ui.createComponent('product', { handle: handle, node: cible, moneyFormat: '%E2%82%AC%7B%7Bamount_with_comma_separator%7D%7D', options: o });
    });
  }

  /* Changer de langue recharge la page pour traduire le panier et les boutons */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.langues button');
    if (b && pret && b.dataset.l !== document.documentElement.lang) setTimeout(function () { location.reload(); }, 50);
  }, true);

  window.EeteeShop = { collection: collection, produit: produit, charger: charger };
})();
