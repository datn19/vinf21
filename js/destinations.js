export async function renderDestination(main, page) {
  if (['car', 'historical', 'scooter'].includes(page.kind)) {
    const { renderDestinationProduct } = await import(
      './destination-products.js'
    );
    return renderDestinationProduct(main, page);
  }
  if (page.kind === 'tool') {
    const { renderCostTool } = await import('./customer-tools.js');
    return renderCostTool(main, page);
  }
  if (page.kind === 'shop') {
    const { renderShopSimulation } = await import('./customer-tools.js');
    return renderShopSimulation(main, page);
  }
  const services = await import('./destination-services.js');
  if (page.kind === 'service') return services.renderService(main, page);
  if (page.kind === 'documents') return services.renderDocuments(main, page);
  if (page.kind === 'locator') return services.renderLocations(main, page);
  if (page.id === 'contracts') return services.renderContracts(main, page);
  if (page.kind === 'policy') return services.renderPolicy(main, page);
  if (page.kind === 'news') return services.renderNews(main, page);
  if (page.kind === 'energy') return services.renderEnergy(main, page);
  if (page.kind === 'estore') return services.renderEstore(main, page);
}
