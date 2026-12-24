import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import About from './About';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
  },
}));

vi.mock('../components/ui/FadeIn', () => ({
  default: ({ children, ...props }) => <div {...props}>{children}</div>,
}));

vi.mock('../components/ui/AnimatedCounter', () => ({
  default: () => <span>0</span>,
}));

const getField = (label) => screen.getByLabelText(label);

function fillValidForm(phone = '09123456789') {
  fireEvent.change(getField('نام و نام خانوادگی'), {
    target: { name: 'name', value: 'علی رضایی' },
  });
  fireEvent.change(getField('شماره موبایل'), {
    target: { name: 'phone', value: phone },
  });
  fireEvent.change(getField('متن پیام'), {
    target: { name: 'message', value: 'برای خرید راهنمایی می‌خواهم.' },
  });
}

describe('About contact form', () => {
  beforeEach(() => {
    api.post.mockResolvedValue({ status: 201 });
    api.get.mockRejectedValue(new Error('Page content unavailable'));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('loads editable About content from the public content API', async () => {
    api.get.mockResolvedValueOnce({
      data: {
        title_line_one: 'داستان فروشگاه',
        title_line_two: 'عنوان قابل ویرایش',
        story_paragraph_one: 'متن معرفی مدیریت‌شده',
        story_paragraph_two: 'پاراگراف دوم',
        experience_years: 18,
        loyal_customers: 1200,
        contact_intro: 'برای ارتباط تماس بگیرید',
        meta_title: 'درباره ما - تست',
        meta_desc: 'توضیحات تست',
      },
    });

    render(<About />);

    expect(api.get).toHaveBeenCalledWith('/core/about/', { skipAuth: true });
    expect(await screen.findByRole('heading', { name: /عنوان قابل ویرایش/ })).toBeInTheDocument();
    expect(screen.getByText('متن معرفی مدیریت‌شده')).toBeInTheDocument();
    expect(screen.getByText('برای ارتباط تماس بگیرید')).toBeInTheDocument();
  });

  it('rejects invalid name characters without putting them into the field', () => {
    render(<About />);

    const name = getField('نام و نام خانوادگی');
    fireEvent.change(name, {
      target: { name: 'name', value: 'Ali123' },
    });

    expect(name).toHaveValue('');
    expect(screen.getByText('نام فقط می‌تواند شامل حروف و جداکننده‌های مجاز باشد.')).toBeInTheDocument();
  });

  it('updates name validation while typing and clears it after correction', () => {
    render(<About />);

    const name = getField('نام و نام خانوادگی');
    fireEvent.change(name, { target: { name: 'name', value: 'Ali123' } });

    expect(name).toHaveValue('');
    expect(screen.getByText('نام فقط می‌تواند شامل حروف و جداکننده‌های مجاز باشد.')).toBeInTheDocument();

    fireEvent.change(name, { target: { name: 'name', value: 'Ali Smith' } });
    expect(name).toHaveValue('Ali Smith');
    expect(screen.queryByText('نام فقط می‌تواند شامل حروف و جداکننده‌های مجاز باشد.')).not.toBeInTheDocument();
  });

  it('updates phone validation while typing and clears it for a valid number', () => {
    render(<About />);

    const phone = getField('شماره موبایل');
    fireEvent.change(phone, { target: { name: 'phone', value: '0912' } });

    expect(screen.getByText('شماره موبایل باید ۱۱ رقم و با 09 شروع شود.')).toBeInTheDocument();

    fireEvent.change(phone, { target: { name: 'phone', value: '09123456789' } });
    expect(phone).toHaveValue('09123456789');
    expect(screen.queryByText('شماره موبایل باید ۱۱ رقم و با 09 شروع شود.')).not.toBeInTheDocument();
  });

  it('shows a live message error for whitespace-only text and clears it when corrected', () => {
    render(<About />);

    const message = getField('متن پیام');
    fireEvent.change(message, { target: { name: 'message', value: '   ' } });

    expect(screen.getByText('متن پیام نمی‌تواند فقط شامل فاصله باشد.')).toBeInTheDocument();

    fireEvent.change(message, { target: { name: 'message', value: 'متن معتبر' } });
    expect(screen.queryByText('متن پیام نمی‌تواند فقط شامل فاصله باشد.')).not.toBeInTheDocument();
  });

  it('normalizes Persian and Arabic digits in the phone field', () => {
    render(<About />);

    const phone = getField('شماره موبایل');
    fireEvent.change(phone, {
      target: { name: 'phone', value: '۰۹۱۲٣٤٥٦٧٨٩' },
    });

    expect(phone).toHaveValue('09123456789');
  });

  it('shows required-field validation and does not call the API for an empty form', () => {
    render(<About />);

    fireEvent.click(screen.getByRole('button', { name: 'ارسال پیام' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'لطفاً نام، شماره موبایل و متن پیام را پر کنید'
    );
    expect(api.post).not.toHaveBeenCalled();
  });

  it('sends a valid form, normalizes +98, and clears fields after success', async () => {
    render(<About />);
    fillValidForm('+989123456789');

    fireEvent.click(screen.getByRole('button', { name: 'ارسال پیام' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/core/contact/',
        {
          name: 'علی رضایی',
          phone: '09123456789',
          subject: 'سوال درباره محصولات',
          message: 'برای خرید راهنمایی می‌خواهم.',
        },
        { skipAuth: true }
      );
    });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'پیام شما با موفقیت ارسال شد'
    );
    expect(getField('نام و نام خانوادگی')).toHaveValue('');
    expect(getField('شماره موبایل')).toHaveValue('');
    expect(getField('متن پیام')).toHaveValue('');
  });

  it('preserves entered values and shows an error when the API request fails', async () => {
    api.post.mockRejectedValueOnce(new Error('Network unavailable'));
    render(<About />);
    fillValidForm();

    fireEvent.click(screen.getByRole('button', { name: 'ارسال پیام' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'ارسال پیام ناموفق بود. لطفاً بعداً دوباره تلاش کنید.'
    );
    expect(getField('نام و نام خانوادگی')).toHaveValue('علی رضایی');
    expect(getField('شماره موبایل')).toHaveValue('09123456789');
    expect(getField('متن پیام')).toHaveValue('برای خرید راهنمایی می‌خواهم.');
  });

  it('prevents duplicate submissions while the first request is pending', async () => {
    let resolveRequest;
    api.post.mockImplementationOnce(
      () => new Promise((resolve) => { resolveRequest = resolve; })
    );
    render(<About />);
    fillValidForm();

    const form = getField('نام و نام خانوادگی').closest('form');
    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(api.post).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRequest({ status: 201 });
    });
    expect(await screen.findByRole('status')).toBeInTheDocument();
  });

  it('clears the success timer when the component unmounts', async () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    render(<About />);
    fillValidForm();

    await act(async () => {
      fireEvent.submit(getField('نام و نام خانوادگی').closest('form'));
      await Promise.resolve();
    });

    expect(api.post).toHaveBeenCalledTimes(1);
    const scheduledTimer = vi.getTimerCount();
    expect(scheduledTimer).toBeGreaterThan(0);

    cleanup();
    expect(clearTimeoutSpy).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
