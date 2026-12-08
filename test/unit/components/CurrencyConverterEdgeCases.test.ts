import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/vue';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick, reactive } from 'vue';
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

  it('should recalculate the shown result when changing tab after an operation', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.update(input, '100');
    await fireEvent.click(await screen.findByText('Iniciar operación'));
    expect(await screen.findByText('S/ 380.00')).toBeTruthy();

    await fireEvent.click(await screen.findByText('Dolár venta'));

    expect(screen.queryByText('S/ 380.00')).toBeNull();
    expect(input.value).toBe('4.000');
    expect(await screen.findByText('$ 1.00')).toBeTruthy();
  });

  it('should hide the result when swapping after editing the amount', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.update(input, '50');

    await fireEvent.click(document.querySelector('.rotate-custom') as Element);

    expect(await screen.findByText('$ 0.00')).toBeTruthy();
  });

  it('should not compute a result when rates change before an operation', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.update(input, '10');
    store.convertToSoles.mockClear();

    store.purchasePrice = 4.2;
    await nextTick();

    expect(store.convertToSoles).not.toHaveBeenCalled();
  });

  it('should keep the start button disabled for a whitespace-only amount', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.update(input, ' ');
    const button = (await screen.findByText('Iniciar operación')).closest('button');

    expect(input.value).toBe('');
    expect(button?.disabled).toBe(true);
  });

  it('should show the prefix of the sale price when no conversion is shown on Venta', async () => {
    render(CurrencyConverter);
    await fireEvent.click(await screen.findByText('Dolár venta'));
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.update(input, '8');

    expect(await screen.findByText('$ 0.00')).toBeTruthy();
    expect(await screen.findByText('S/')).toBeTruthy();
  });

  it('should restore the purchase price and currencies when returning to the Compra tab', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;

    await fireEvent.click(await screen.findByText('Dolár venta'));
    expect(input.value).toBe('4.000');

    await fireEvent.click(await screen.findByText('Dolár compra'));
    expect(input.value).toBe('3.800');
    expect(await screen.findByText('S/ 14.44')).toBeTruthy();
  });

  it('should reload the amount of the active tab when rates finish loading again', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.click(await screen.findByText('Dolár venta'));

    store.loading = true;
    await nextTick();
    store.salePrice = 4.5;
    store.loading = false;
    await nextTick();

    const reloaded = (await screen.findByRole('textbox')) as HTMLInputElement;
    expect(reloaded.value).toBe('4.500');
    expect(input).toBeTruthy();
  });

  it('should hide the result when the amount is cleared and the tab is swapped', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.update(input, '');

    await fireEvent.click(document.querySelector('.rotate-custom') as Element);

    expect(await screen.findByText('$ 0.00')).toBeTruthy();
  });

  it('should keep the result hidden when changing tab after editing the amount', async () => {
    render(CurrencyConverter);
    const input = (await screen.findByRole('textbox')) as HTMLInputElement;
    await fireEvent.update(input, '25');

    await fireEvent.click(await screen.findByText('Dolár venta'));

    expect(input.value).toBe('4.000');
    expect(await screen.findByText('$ 0.00')).toBeTruthy();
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
