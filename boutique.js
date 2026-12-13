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

  /* Sélecteur de format en « bulle » : bords ronds, reflet doux, légère ombre */
  var bulle = function () {
    return { 'font-size': '14px', color: ENCRE, 'border-radius': '999px', border: '1px solid rgba(176,125,26,0.35)',
      'background-color': '#fffdf8', 'background-image': 'linear-gradient(180deg,#ffffff 0%,#f7efe0 100%)',
      'box-shadow': 'inset 0 1px 2px rgba(255,255,255,0.95), 0 4px 12px rgba(176,125,26,0.14)',
      'padding-left': '18px', 'padding-right': '36px', height: '44px' };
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
          product: { 'text-align': 'center', 'background-color': 'rgba(255,255,255,0.72)', 'border-radius': '28px',
            'padding': '18px 18px 22px', 'box-shadow': '0 10px 30px rgba(90,65,30,0.10), inset 0 1px 0 rgba(255,255,255,0.9)',
            'margin-bottom': '40px',
            '@media (min-width: 601px)': { 'max-width': 'calc(33.333% - 36px)', width: 'calc(33.333% - 36px)', 'margin-left': '36px', 'margin-bottom': '56px' } },
          title: Object.assign({ 'font-size': '20px', color: ENCRE }, titrePolice),
          price: Object.assign({ color: ENCRE, 'font-size': '15px' }, police),
          compareAt: police, unitPrice: police,
          options: police, select: Object.assign(bulle(), police),
          selectIcon: { fill: OR },
          button: bouton(false),
          img: { 'border-radius': '18px' }
        },
        text: { button: t.ajouter, outOfStock: t.epuise, unavailable: t.indispo }
      };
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
          select: Object.assign({ 'font-size': '14px', color: '#f5efe2', 'background-color': 'rgba(255,255,255,.06)', 'border-color': 'rgba(242,207,107,.5)', 'border-radius': '999px', height: '44px', 'padding-left': '18px', 'box-shadow': 'inset 0 1px 0 rgba(255,255,255,.12), 0 4px 14px rgba(0,0,0,.25)' }, police),
          selectIcon: { fill: '#f2cf6b' },
          button: bouton(true)
        },
        text: { button: t.ajouter, outOfStock: t.epuise, unavailable: t.indispo }
      };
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
