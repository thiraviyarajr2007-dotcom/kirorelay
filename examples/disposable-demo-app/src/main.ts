import { formatServiceBanner } from './banner.js';

const root = document.getElementById('app');
if (root) {
  const banner = formatServiceBanner('us-east-1', '1.0.0');
  root.innerHTML = `<h1>${banner}</h1><p>Healthy baseline deployment for KiroRelay live recovery verification.</p>`;
}
