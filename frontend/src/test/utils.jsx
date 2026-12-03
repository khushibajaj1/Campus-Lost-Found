import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';

export const renderWithRouter = (ui, { route = '/' } = {}) =>
  render(<MemoryRouter initialEntries={[route]}><ToastProvider>{ui}</ToastProvider></MemoryRouter>);

export const makeItem = (over = {}) => ({
  id: 'i1', title: 'Black backpack', description: 'A black backpack with a laptop sleeve', category: 'bags',
  itemType: 'found', location: 'Main Library', eventDate: '2026-11-01T00:00:00.000Z', images: [],
  listingStatus: 'active', owner: { id: 'u1', name: 'Rohan' }, createdAt: '2026-11-02T00:00:00.000Z', ...over,
});
