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
          payer: 'Checkout', vide: 'Your cart is empty', note: 'Shipping calculated at checkout · For delivery before Christmas, order by 16 December', suite: 'More prints' }
      : { ajouter: 'Ajouter au panier', epuise: 'Épuisé', indispo: 'Indisponible', panier: 'Panier', total: 'Sous-total',
          payer: 'Commander', vide: 'Votre panier est vide', note: 'Livraison calculée à l’étape suivante · Pour une livraison avant Noël, commandez jusqu’au 16 décembre', suite: 'Plus de tirages' };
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
  /* Sélecteur de format en verre : sur la pierre (verre dépoli clair) ou sur fond sombre (fiche) */
  var bulle = function (sombre) {
    return { 'font-size': '14px', color: sombre ? CREME : ENCRE, 'border-radius': '999px',
      '-webkit-appearance': 'none', appearance: 'none', 'padding-top': '0', 'padding-bottom': '0',
      'padding-left': '20px', 'padding-right': '40px', height: '46px', 'line-height': '46px',
      border: sombre ? '1px solid rgba(255,255,255,0.32)' : '1px solid rgba(255,255,255,0.85)',
      'background-color': sombre ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.55)',
      'background-image': sombre
        ? 'linear-gradient(180deg,rgba(255,255,255,0.22) 0%,rgba(255,255,255,0.04) 55%,rgba(242,207,107,0.10) 100%)'
        : 'linear-gradient(180deg,rgba(255,255,255,0.75) 0%,rgba(255,255,255,0.25) 60%,rgba(242,207,107,0.18) 100%)',
      'box-shadow': sombre
        ? 'inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -1px 2px rgba(0,0,0,0.25), 0 6px 18px rgba(0,0,0,0.30)'
        : 'inset 0 1px 1px rgba(255,255,255,0.95), inset 0 -1px 2px rgba(120,90,40,0.15), 0 6px 16px rgba(60,40,15,0.18)',
      '-webkit-backdrop-filter': 'blur(12px) saturate(150%)', 'backdrop-filter': 'blur(12px) saturate(150%)' };
  };
  /* Un seul cadre : on neutralise l'encadré blanc que Shopify met autour du sélecteur */
  var sansCadre = { border: 'none', 'background-color': 'transparent', 'box-shadow': 'none', 'border-radius': '999px', padding: '0' };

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
          product: { 'text-align': 'center', 'background-color': '#fffdf9', 'background-image': 'linear-gradient(180deg,#ffffff 0%,#f8f2e8 100%)', 'border-radius': '28px',
            'padding': '18px 18px 22px', 'box-shadow': '0 14px 34px rgba(60,40,15,0.22), inset 0 0 0 1px rgba(255,255,255,0.35)',
            'margin-bottom': '40px',
            '@media (min-width: 601px)': { 'max-width': 'calc(33.333% - 36px)', width: 'calc(33.333% - 36px)', 'margin-left': '36px', 'margin-bottom': '56px' } },
          title: Object.assign({ 'font-size': '21px', color: ENCRE, }, titrePolice),
          price: Object.assign({ color: '#6b4c10', 'font-size': '15px', 'font-weight': '500' }, police),
          compareAt: police, unitPrice: police,
          options: Object.assign({ color: ENCRE }, police), select: Object.assign(bulle(false), police),
          selectIcon: { fill: OR },
          button: bouton(false),
          img: { 'border-radius': '18px', 'box-shadow': '0 8px 22px rgba(40,25,5,0.35)' }
        },
        text: { button: t.ajouter, outOfStock: t.epuise, unavailable: t.indispo }
      };
      o.option = { styles: { wrapper: sansCadre, select: Object.assign(bulle(false), police), selectIcon: { fill: OR }, label: Object.assign({ color: ENCRE }, police) } };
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

  function produit(noeud, handle, clair) {
    noeud.innerHTML = '';
    var cible = document.createElement('div'); noeud.appendChild(cible);
    var sombre = !clair;
    return charger().then(function (ui) {
      var t = T(), o = optionsCommunes(t);
      o.product = {
        contents: { img: false, title: false, price: true, options: true, button: true, description: false },
        styles: {
          product: { 'text-align': 'center', 'max-width': '360px', 'margin-left': 'auto', 'margin-right': 'auto' },
          price: Object.assign({ color: sombre ? '#f5efe2' : '#6b4c10', 'font-size': '16px' }, police),
          select: Object.assign(bulle(sombre), police),
          selectIcon: { fill: sombre ? '#f2cf6b' : OR },
          button: bouton(sombre)
        },
        text: { button: t.ajouter, outOfStock: t.epuise, unavailable: t.indispo }
      };
      o.option = { styles: { wrapper: sansCadre, select: Object.assign(bulle(sombre), police), selectIcon: { fill: sombre ? '#f2cf6b' : OR }, label: Object.assign({ color: sombre ? CREME : ENCRE }, police) } };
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
