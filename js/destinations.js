const serviceRenderers = {
  service: 'renderService',
  documents: 'renderDocuments',
  policy: 'renderPolicy',
  news: 'renderNews',
  energy: 'renderEnergy',
  estore: 'renderEstore',
};

export async function renderDestination(main, page) {
  if (['car', 'historical', 'scooter'].includes(page.kind)) {
    const { renderDestinationProduct } =
      await import('./destination-products.js');
    return renderDestinationProduct(main, page);
  }
  if (page.kind === 'tool' || page.kind === 'shop') {
    const { renderCostTool, renderShopSimulation } =
      await import('./customer-tools.js');
    return page.kind === 'tool'
      ? renderCostTool(main, page)
      : renderShopSimulation(main, page);
  }
  if (page.kind === 'locator') {
    const { mountLocator } = await import('./location-locator.js');
    return mountLocator(main, page);
  }
  const render =
    page.id === 'contracts' ? 'renderContracts' : serviceRenderers[page.kind];
  if (render) {
    const services = await import('./destination-services.js');
    return services[render](main, page);
  }
}
