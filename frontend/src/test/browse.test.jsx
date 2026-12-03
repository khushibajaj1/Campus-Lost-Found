import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderWithRouter, makeItem } from './utils';
import Browse from '../pages/Browse';
import ItemFilters from '../components/ItemFilters';
import ItemCard from '../components/ItemCard';
import Pagination from '../components/Pagination';
import ImageUploader from '../components/ImageUploader';
import { useState } from 'react';

const list = vi.hoisted(() => vi.fn());
vi.mock('../services', () => ({ itemsApi: { list } }));

const page = (items, total = items.length) => ({ items, pagination: { page: 1, limit: 9, total, pages: Math.max(1, Math.ceil(total / 9)) } });

beforeEach(() => list.mockReset());

describe('Browse', () => {
  it('renders listings from the API', async () => {
    list.mockResolvedValue(page([makeItem(), makeItem({ id: 'i2', title: 'Blue bottle', itemType: 'lost' })]));
    renderWithRouter(<Browse />);
    expect(await screen.findByText('Black backpack')).toBeInTheDocument();
    expect(screen.getByText('Blue bottle')).toBeInTheDocument();
  });

  it('debounces search: one request for the final text, sent as q', async () => {
    list.mockResolvedValue(page([makeItem()]));
    renderWithRouter(<Browse />);
    await screen.findByText('Black backpack');
    list.mockClear();
    await userEvent.type(screen.getByLabelText('Search listings'), 'wallet');
    await waitFor(() => expect(list).toHaveBeenCalledWith(expect.objectContaining({ q: 'wallet' })), { timeout: 2000 });
    expect(list.mock.calls.every(([p]) => p.q === 'wallet')).toBe(true); // no calls for 'w', 'wa'…
    expect(list).toHaveBeenCalledTimes(1);
  });

  it('applies filters to the request and can clear them', async () => {
    list.mockResolvedValue(page([makeItem()]));
    renderWithRouter(<Browse />);
    await screen.findByText('Black backpack');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'keys');
    await waitFor(() => expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ category: 'keys' })));
    await userEvent.click(screen.getByRole('button', { name: /clear filters/i }));
    await waitFor(() => expect(list.mock.lastCall[0].category).toBeUndefined());
  });

  it('shows an empty state with a way to reset', async () => {
    list.mockResolvedValue(page([]));
    renderWithRouter(<Browse />, { route: '/browse?q=zzz' });
    expect(await screen.findByText('No items match your search')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /clear search and filters/i })).toBeInTheDocument();
  });

  it('shows an error state and retries', async () => {
    list.mockRejectedValueOnce({ response: { data: { message: 'Server exploded' } } }).mockResolvedValue(page([makeItem()]));
    renderWithRouter(<Browse />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('Black backpack')).toBeInTheDocument();
  });
});

describe('ItemFilters', () => {
  it('reports changes and enables Clear only when a filter is active', async () => {
    const onChange = vi.fn(); const onClear = vi.fn();
    const { rerender } = renderWithRouter(<ItemFilters values={{}} onChange={onChange} onClear={onClear} />);
    expect(screen.getByRole('button', { name: /clear filters/i })).toBeDisabled();
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'lost');
    expect(onChange).toHaveBeenCalledWith({ itemType: 'lost' });
    rerender(<ItemFilters values={{ itemType: 'lost' }} onChange={onChange} onClear={onClear} />);
    await userEvent.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(onClear).toHaveBeenCalled();
  });
});

describe('ItemCard and Pagination', () => {
  it('renders the key listing fields and links to the details page', () => {
    renderWithRouter(<ItemCard item={makeItem()} />);
    expect(screen.getByText('Found')).toBeInTheDocument();
    expect(screen.getByText('Main Library')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Black backpack' })).toHaveAttribute('href', '/items/i1');
  });

  it('navigates pages', async () => {
    const onChange = vi.fn();
    renderWithRouter(<Pagination page={2} pages={5} total={45} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    expect(onChange).toHaveBeenCalledWith(3);
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('ImageUploader', () => {
  function Harness() { const [files, setFiles] = useState([]); return <ImageUploader files={files} onFilesChange={setFiles} />; }
  it('rejects unsupported file types with a message', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn();
    renderWithRouter(<Harness />);
    const input = screen.getByTestId('image-input');
    await userEvent.upload(input, new File(['x'], 'doc.pdf', { type: 'application/pdf' }), { applyAccept: false });
    expect(await screen.findByRole('alert')).toHaveTextContent(/only jpg, png or webp/i);
  });
  it('previews an accepted image and lets you remove it', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn();
    renderWithRouter(<Harness />);
    await userEvent.upload(screen.getByTestId('image-input'), new File(['x'], 'a.png', { type: 'image/png' }));
    expect(await screen.findByAltText('Selected item preview')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /remove photo/i }));
    expect(screen.queryByAltText('Selected item preview')).not.toBeInTheDocument();
  });
});
