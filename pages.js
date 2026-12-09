// Product and service links carry the brief between ordinary HTML pages.
const inquiryForm = document.querySelector('#inquiry-form');
if (inquiryForm) {
  const params = new URLSearchParams(location.search);
  for (const name of ['category', 'interest']) {
    const field = inquiryForm.elements.namedItem(name);
    const value = params.get(name);
    if (value && [...field.options].some(option => option.value === value)) {
      field.value = value;
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  const topic = params.get('topic');
  if (topic && topic.length <= 200) inquiryForm.elements.message.value = `I would like to discuss ${topic}.`;
}

// Keep links to the former single-page sections useful after the move.
if (document.body.dataset.page === 'home') {
  const oldSections = {
    about: 'about.html', expertise: 'services.html', 'trade-services': 'services.html#trade-services',
    products: 'products.html', approach: 'about.html#approach', markets: 'markets.html',
    faq: 'contact.html#faq', contact: 'contact.html#contact'
  };
  const id = location.hash.slice(1);
  if (oldSections[id]) location.replace('./' + oldSections[id]);
  else if (/^product-(food|textiles|building|home|electronics|equipment|automobiles|spare-parts)$/.test(id)) {
    location.replace('./' + id + '.html');
  }
}
