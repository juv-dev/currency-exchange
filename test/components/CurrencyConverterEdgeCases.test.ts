import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/vue';
import { createPinia, setActivePinia } from 'pinia';
import { reactive } from 'vue';
import CurrencyConverter from '~/components/CurrencyConverter.vue';
import { useExchangeStore } from '~/stores/exchange';

vi.mock('~/firebase/config', () => ({
  db: {
    collection: vi.fn().mockReturnThis(),
    doc: vi.fn().mockReturnThis(),
    onSnapshot: vi.fn(() => () => {})
  }
}));

vi.mock('~/stores/exchange', () => ({
  useExchangeStore: vi.fn()
}));

describe('CurrencyConverter.vue edge cases', () => {
  let store: {
    purchasePrice: number;
    salePrice: number;
    loading: boolean;
    error: string | null;
    convertToDollars: ReturnType<typeof vi.fn>;
    convertToSoles: ReturnType<typeof vi.fn>;
    $reset: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    setActivePinia(createPinia());

    store = reactive({
      purchasePrice: 3.8,
      salePrice: 4,
      loading: false,
      error: null,
      convertToDollars: vi.fn().mockImplementation((soles: number) => soles / 3.8),
      convertToSoles: vi.fn().mockImplementation((dollars: number) => dollars * 3.8),
      $reset: vi.fn()
    });

    (useExchangeStore as ReturnType<typeof vi.fn>).mockReturnValue(store);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should prefix a lone decimal point with zero', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;

    await fireEvent.update(input, '.');

    expect(input.value).toBe('0.');
  });

  it('should cap the amount at 999999', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;

    await fireEvent.update(input, '1500000');

    expect(input.value).toBe('999999');
  });

  it('should keep only digits and a single decimal point', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;

    await fireEvent.update(input, '1a2.3.4');

    expect(input.value).toBe('12.34');
  });

  it('should convert dollars to soles with the sale price on the Venta tab', async () => {
    render(CurrencyConverter);
    await fireEvent.click(await screen.findByText('Dolár venta'));
    const swapButton = document.querySelector('.rotate-custom') as Element;
    await fireEvent.click(swapButton);
    await fireEvent.click(swapButton);

    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.update(input, '10');
    await fireEvent.click(await screen.findByText('Iniciar operación'));

    expect(await screen.findByText('$ 2.50')).toBeTruthy();
  });

  it('should toggle between Compra and Venta when swapping repeatedly', async () => {
    render(CurrencyConverter);
    const swapButton = document.querySelector('.rotate-custom') as Element;

    await fireEvent.click(swapButton);
    expect(
      (await screen.findByRole('button', { name: /Dolár venta/i })).className
    ).toContain('text-[#2F00FF]');

    await fireEvent.click(swapButton);
    expect(
      (await screen.findByRole('button', { name: /Dolár compra/i })).className
    ).toContain('text-[#2F00FF]');
  });

  it('should recalculate the shown result when swapping after an operation', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.update(input, '100');
    await fireEvent.click(await screen.findByText('Iniciar operación'));
    expect(await screen.findByText('S/ 380.00')).toBeTruthy();

    await fireEvent.click(document.querySelector('.rotate-custom') as Element);

    expect(screen.queryByText('S/ 380.00')).toBeNull();
    expect(await screen.findByText('$ 1.00')).toBeTruthy();
  });
});
