import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import Licenses from './Licenses';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock('../components/ui/FadeIn', () => ({
  default: ({ children }) => <div>{children}</div>,
}));

describe('Licenses page managed content', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('requests public license content without authentication', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        page: {
          intro: 'محتوای مدیریت‌شده مجوزها',
          store_name: 'گالری نمونه',
          entity_type: 'حقیقی',
          province: 'البرز',
          meta_title: 'مجوزهای نمونه',
          meta_desc: 'توضیحات مجوزهای نمونه',
        },
        licenses: [
          {
            id: 1,
            code: 'enamad',
            title: 'اینماد',
            description: 'هنوز دریافت نشده',
            status: 'not_obtained',
            status_label: 'دریافت نشده',
            license_number: '',
            verification_url: '',
          },
        ],
      },
    });

    render(<Licenses />);

    expect(api.get).toHaveBeenCalledWith('/core/licenses/', { skipAuth: true });
    expect(await screen.findByText('محتوای مدیریت‌شده مجوزها')).toBeInTheDocument();
    expect(screen.getByText('گالری نمونه')).toBeInTheDocument();
    expect(screen.queryByText(/License ID:/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'استعلام رسمی' })).not.toBeInTheDocument();
  });

  it('keeps license numbers and verification links hidden until issued', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        page: {
          intro: 'وضعیت مجوزها',
          store_name: '',
          entity_type: '',
          province: '',
        },
        licenses: [
          {
            id: 2,
            code: 'union',
            title: 'پروانه کسب',
            description: 'در حال پیگیری',
            status: 'in_progress',
            status_label: 'در حال پیگیری',
            license_number: 'MUST-NOT-SHOW',
            verification_url: 'https://example.test/not-issued',
          },
        ],
      },
    });

    render(<Licenses />);

    await waitFor(() => expect(screen.getByText('در حال پیگیری')).toBeInTheDocument());
    expect(screen.queryByText('MUST-NOT-SHOW')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'استعلام رسمی' })).not.toBeInTheDocument();
  });

  it('renders official verification only for an issued license with a URL', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        page: {
          intro: 'وضعیت مجوزها',
          store_name: '',
          entity_type: '',
          province: '',
        },
        licenses: [
          {
            id: 3,
            code: 'union',
            title: 'پروانه کسب',
            description: 'مجوز دریافت شده است.',
            status: 'issued',
            status_label: 'دریافت شده',
            license_number: 'VALID-123',
            verification_url: 'https://example.test/verify',
          },
        ],
      },
    });

    render(<Licenses />);

    expect(await screen.findByText('License ID: VALID-123')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'استعلام رسمی' })).toHaveAttribute(
      'href',
      'https://example.test/verify'
    );
  });
});
