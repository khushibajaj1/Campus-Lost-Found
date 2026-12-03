import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, afterEach, beforeEach } from 'vitest';
import { renderWithRouter, makeItem } from './utils';
import ClaimForm from '../components/ClaimForm';
import ItemForm from '../components/ItemForm';

import { api } from '../services/api';

// Stub the HTTP layer (axios) so the real services code runs too
let post;
beforeEach(() => { post = vi.spyOn(api, 'post'); });
afterEach(() => vi.restoreAllMocks());

describe('ClaimForm', () => {
  it('validates the message before calling the API', async () => {
    renderWithRouter(<ClaimForm item={makeItem()} />);
    await userEvent.type(screen.getByLabelText(/why is this yours/i), 'short');
    await userEvent.click(screen.getByRole('button', { name: /submit claim/i }));
    expect(await screen.findByText(/10\+ characters/i)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  it('submits a claim and reports success', async () => {
    post.mockResolvedValue({ data: { data: { claim: { id: 'c1' } } } });
    const onSubmitted = vi.fn();
    renderWithRouter(<ClaimForm item={makeItem()} onSubmitted={onSubmitted} />);
    await userEvent.type(screen.getByLabelText(/why is this yours/i), 'This is my bag, I left it Monday.');
    await userEvent.type(screen.getByLabelText(/identifying details/i), 'Red keychain');
    await userEvent.click(screen.getByRole('button', { name: /submit claim/i }));
    await waitFor(() => expect(post).toHaveBeenCalledWith('/claims', { itemId: 'i1', message: 'This is my bag, I left it Monday.', verificationDetails: 'Red keychain' }));
    expect(onSubmitted).toHaveBeenCalledWith({ id: 'c1' });
  });

  it('shows the server error, e.g. a duplicate claim', async () => {
    const err = Object.assign(new Error('Request failed with status code 409'), { response: { status: 409, data: { message: 'You already have an active claim on this item' } } });
    post.mockRejectedValue(err);
    renderWithRouter(<ClaimForm item={makeItem()} />);
    await userEvent.type(screen.getByLabelText(/why is this yours/i), 'This is my bag, I left it Monday.');
    await userEvent.click(screen.getByRole('button', { name: /submit claim/i }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('already have an active claim'));
  });

  it('uses finder wording for lost items', () => {
    renderWithRouter(<ClaimForm item={makeItem({ itemType: 'lost' })} />);
    expect(screen.getByLabelText(/where did you find it/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send response/i })).toBeInTheDocument();
  });
});

describe('ItemForm', () => {
  it('blocks submission until required fields are valid', async () => {
    const onSubmit = vi.fn();
    renderWithRouter(<ItemForm type="lost" submitLabel="Post lost item" onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: /post lost item/i }));
    expect(await screen.findByText(/short name/i)).toBeInTheDocument();
    expect(screen.getAllByText('Choose a category').length).toBeGreaterThan(1); // option + error message
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('sends multipart FormData with the item type when valid', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    renderWithRouter(<ItemForm type="found" submitLabel="Post found item" onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Item name'), 'Black wallet');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'wallets');
    await userEvent.type(screen.getByLabelText('Description'), 'Leather wallet found near stairs');
    await userEvent.type(screen.getByLabelText('Date found'), '2026-11-01');
    await userEvent.type(screen.getByLabelText(/where did you find it/i), 'Student Center');
    await userEvent.click(screen.getByRole('button', { name: /post found item/i }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const fd = onSubmit.mock.calls[0][0];
    expect(fd).toBeInstanceOf(FormData);
    expect(fd.get('itemType')).toBe('found');
    expect(fd.get('title')).toBe('Black wallet');
  });
});
