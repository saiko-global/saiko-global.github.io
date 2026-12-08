const productGroups={
  food:{title:'Food & ingredients',image:'goods-food.jpg',alt:'Fresh produce displayed in a food market',description:"Every food enquiry begins with the buyer's intended use. Retail shelves, hospitality kitchens and ingredient purchasing each call for a different conversation about format, quantities and presentation.",examples:['Dry goods and pantry staples','Tea, coffee and culinary ingredients','Packaged food products','Produce enquiries'],detail:'Useful details: product format, packaging size, shelf-life expectations and the destination market.'},
  textiles:{title:'Textiles & workwear',image:'goods-textiles.jpg',alt:'Garments arranged on a clothing rail',description:'A textile brief needs to describe both the material and the finished result. Consider how the item will be used, how it should feel and which details must remain consistent from one order to the next.',examples:['Fabric and material enquiries','Bed and bath textiles','Everyday apparel','Uniforms and workwear'],detail:'Useful details: composition, dimensions, colours, size range and branding or labelling requirements.'},
  building:{title:'Building & interiors',image:'goods-building.jpg',alt:'Architectural plans and design materials',description:'Projects have their own practical constraints. The right conversation starts with where a material will be used, the required finish and the quantity needed for the job, rather than appearance alone.',examples:['Tile, stone and surface materials','Interior finishes','Fixtures and fittings','Project-specific material enquiries'],detail:'Useful details: measurements, finish, sample references, project location and required timing.'},
  home:{title:'Home & everyday goods',image:'goods-home.jpg',alt:'A contemporary living room with furniture and home accessories',description:'Products for homes, hospitality and retail need a clear purpose. Define the customer, the setting and the presentation you have in mind so the discussion can focus on the right range and price position.',examples:['Furniture and room accessories','Kitchen and tableware','Household storage products','Retail-ready everyday items'],detail:'Useful details: materials, dimensions, pack sizes, target customer and the intended sales channel.'},
  packaging:{title:'Packaging & retail supplies',image:'port.jpg',alt:'An aerial view of organised cargo and shipping containers',description:'Packaging is part of the product experience as well as the movement of goods. The item being packed, the way it is handled and the point of sale all help define what a useful packaging brief should contain.',examples:['Cartons and protective packaging','Bags and flexible packaging','Labels and printed materials','Retail and display supplies'],detail:'Useful details: internal dimensions, material, print artwork, order volume and handling requirements.'},
  equipment:{title:'Equipment & components',image:'goods-equipment.jpg',alt:'Tools, components and technical drawings on an engineering workbench',description:'For technical products, a model reference or specification can be more useful than a broad category name. Explain the application and the part that needs to fit into it, especially when compatibility affects the purchase.',examples:['Equipment enquiries','Replacement parts','Industrial components','Application-specific supplies'],detail:'Useful details: manufacturer or model reference, technical specifications, quantities and the intended application.'}
};
const productTabs=[...document.querySelectorAll('[data-product]')];
const productPanel=document.querySelector('#product-panel');
const productLink=document.querySelector('#catalog-inquiry');
let selectedProduct='food';
function selectProduct(key,focus=false){
  const product=productGroups[key];if(!product)return;
  selectedProduct=key;
  for(const tab of productTabs){const active=tab.dataset.product===key;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;if(active&&focus){tab.focus({preventScroll:true});tab.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});}}
  productPanel.setAttribute('aria-labelledby',`tab-${key}`);
  document.querySelector('#catalog-title').textContent=product.title;
  document.querySelector('#catalog-description').textContent=product.description;
  document.querySelector('#catalog-detail').textContent=product.detail;
  const image=document.querySelector('#catalog-image');image.src=`./assets/${product.image}`;image.alt=product.alt;
  const list=document.querySelector('#catalog-examples');list.replaceChildren(...product.examples.map(text=>{const item=document.createElement('li');item.textContent=text;return item;}));
  productLink.dataset.category=key;
}
for(const tab of productTabs){
  tab.addEventListener('click',()=>selectProduct(tab.dataset.product));
  tab.addEventListener('keydown',event=>{
    let index=productTabs.indexOf(tab);
    if(event.key==='ArrowRight'||event.key==='ArrowDown')index=(index+1)%productTabs.length;
    else if(event.key==='ArrowLeft'||event.key==='ArrowUp')index=(index-1+productTabs.length)%productTabs.length;
    else if(event.key==='Home')index=0;
    else if(event.key==='End')index=productTabs.length-1;
    else return;
    event.preventDefault();selectProduct(productTabs[index].dataset.product,true);
  });
}
function syncTabOrientation(){document.querySelector('.catalog-tabs').setAttribute('aria-orientation',matchMedia('(max-width:1199px)').matches?'horizontal':'vertical');}
syncTabOrientation();matchMedia('(max-width:1199px)').addEventListener('change',syncTabOrientation);
productLink.addEventListener('click',()=>{document.querySelector('[name=category]').value=selectedProduct;});
document.querySelectorAll('[data-topic]').forEach(link=>link.addEventListener('click',()=>{const message=document.querySelector('[name=message]');if(!message.value.trim())message.value=`I would like to discuss ${link.dataset.topic.toLowerCase()}.`;document.querySelector('[name=interest]').value='both';}));
