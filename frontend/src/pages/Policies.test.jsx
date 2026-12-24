import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import Policies from './Policies';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn() },
}));

vi.mock('../components/ui/FadeIn', () => ({
  default: ({ children }) => <div>{children}</div>,
}));

describe('Policies managed content', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('loads policy sections and FAQs from the public API', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        sections: [{
          key: 'terms',
          tab_label: 'قوانین سفارش',
          title: 'قوانین مدیریت‌شده',
          clauses: [{ id: 1, heading: 'بند تازه', body: 'متن تازه از API' }],
        }, {
          key: 'privacy',
          tab_label: 'حریم خصوصی',
          title: 'سیاست حریم خصوصی',
          clauses: [{ id: 2, heading: 'اطلاعات', body: 'متن حریم خصوصی' }],
        }],
        faqs: [{ id: 1, question: 'پرسش جدید؟', answer: 'پاسخ جدید' }],
      },
    });

    render(<Policies />);

    expect(api.get).toHaveBeenCalledWith('/core/policies/', { skipAuth: true });
    expect(await screen.findByText('قوانین مدیریت‌شده')).toBeInTheDocument();
    expect(screen.getByText('متن تازه از API')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /قوانین سفارش/, selected: true })).toBeInTheDocument();
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'policies-tab-terms');
    expect(screen.getByRole('tab', { name: /سوالات متداول/ })).toHaveAttribute('tabindex', '-1');

    fireEvent.click(await screen.findByRole('tab', { name: /سوالات متداول/ }));
    expect(screen.getByText('پرسش جدید؟')).toBeInTheDocument();
    expect(screen.getByText('پاسخ جدید')).toBeInTheDocument();
  });

  it('keeps the existing page content when the API is unavailable', async () => {
    api.get.mockRejectedValueOnce(new Error('API unavailable'));

    render(<Policies />);

    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(1));
    expect(screen.getByText('قوانین ثبت سفارش و خرید')).toBeInTheDocument();
    expect(screen.getByText(/تمامی فرآیندهای خرید در گالری طلا/)).toBeInTheDocument();
  });

  it('supports keyboard navigation and keeps tab selection semantics in sync', async () => {
    api.get.mockRejectedValueOnce(new Error('API unavailable'));
    render(<Policies />);

    const termsTab = screen.getByRole('tab', { name: /قوانین خرید/ });
    termsTab.focus();
    fireEvent.keyDown(termsTab, { key: 'ArrowRight' });

    const privacyTab = screen.getByRole('tab', { name: /حریم خصوصی/ });
    expect(privacyTab).toHaveFocus();
    expect(privacyTab).toHaveAttribute('aria-selected', 'true');
    expect(termsTab).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'policies-tab-privacy');

    fireEvent.keyDown(privacyTab, { key: 'End' });
    expect(screen.getByRole('tab', { name: /سوالات متداول/ })).toHaveFocus();
  });

  it('renders the initial policy panel without an entrance-animation wrapper', () => {
    api.get.mockRejectedValueOnce(new Error('API unavailable'));
    const { container } = render(<Policies />);
    const panel = screen.getByRole('tabpanel');
    expect(panel).toBeVisible();
    expect(panel.className).not.toMatch(/opacity-0|translate-y/);
    expect(container.querySelector('[role="tablist"]')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  it('selects the first available section when the API omits the default tab', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        sections: [{
          key: 'privacy',
          tab_label: 'حریم داده‌ها',
          title: 'حریم خصوصی به‌روز',
          clauses: [{ id: 8, heading: 'اطلاعات', body: 'متن حریم خصوصی' }],
        }],
        faqs: [],
      },
    });

    render(<Policies />);

    expect(await screen.findByRole('tab', { name: /حریم داده‌ها/ })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('حریم خصوصی به‌روز')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /سوالات متداول/ })).not.toBeInTheDocument();
  });

  it('supports ArrowLeft and Home keyboard navigation', async () => {
    api.get.mockRejectedValueOnce(new Error('API unavailable'));
    render(<Policies />);

    const termsTab = screen.getByRole('tab', { name: /قوانین خرید/ });
    termsTab.focus();
    fireEvent.keyDown(termsTab, { key: 'ArrowLeft' });

    const faqTab = screen.getByRole('tab', { name: /سوالات متداول/ });
    expect(faqTab).toHaveFocus();
    expect(faqTab).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(faqTab, { key: 'Home' });
    expect(termsTab).toHaveFocus();
    expect(termsTab).toHaveAttribute('aria-selected', 'true');
  });

  it('keeps FAQ answers collapsed until their summary is activated', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        sections: [],
        faqs: [{ id: 1, question: 'پرسش تستی؟', answer: 'پاسخ تستی' }],
      },
    });

    render(<Policies />);

    const faqTab = await screen.findByRole('tab', { name: /سوالات متداول/ });
    fireEvent.click(faqTab);
    const answer = screen.getByText('پاسخ تستی');
    expect(answer.closest('details')).not.toHaveAttribute('open');

    fireEvent.click(screen.getByText('پرسش تستی؟'));
    expect(answer.closest('details')).toHaveAttribute('open');
  });

  it('renders HTML-like policy content as text rather than executable markup', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        sections: [{
          key: 'terms',
          tab_label: 'قوانین',
          title: 'عنوان امن',
          clauses: [{
            id: 1,
            heading: '<img src=x onerror=alert(1)>',
            body: '<script>alert(1)</script>',
          }],
        }],
        faqs: [],
      },
    });

    const { container } = render(<Policies />);

    expect(await screen.findByText('<script>alert(1)</script>')).toBeInTheDocument();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img[src="x"]')).toBeNull();
  });

});
