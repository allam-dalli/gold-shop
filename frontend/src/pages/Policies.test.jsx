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

vi.mock('framer-motion', async () => {
  const ReactModule = await import('react');
  const Motion = ReactModule.forwardRef(({ children, ...props }, ref) => (
    <div ref={ref} {...Object.fromEntries(Object.entries(props).filter(([key]) => !['layoutId', 'initial', 'animate', 'exit', 'transition'].includes(key)))}>
      {children}
    </div>
  ));
  return {
    m: { div: Motion },
    AnimatePresence: ({ children }) => <>{children}</>,
  };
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

});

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
    expect(screen.getByRole('tab', { name: /حریم خصوصی/ })).toHaveAttribute('tabindex', '-1');

    fireEvent.click(await screen.findByRole('button', { name: /سوالات متداول/ }));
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
});
