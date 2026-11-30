import { describe, it, expect, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, screen } from '@/test-utils/render';
import type { PaymentOrder } from '../schemas/payment.schema';
import { PaymentDataTable } from './payment-data-table';

const mockOrders: PaymentOrder[] = [
  {
    id: 'p-1',
    orderId: 'ord-pending-1',
    productCode: 'BLUE_TICK',
    amount: 199000,
    currency: 'VND',
    status: 'PENDING',
    createdAt: '2026-10-24T07:16:28Z',
    expiresAt: '2026-10-24T07:31:28Z',
  },
  {
    id: 'p-2',
    orderId: 'ord-success-2',
    productCode: 'BLUE_TICK',
    amount: 199000,
    currency: 'VND',
    status: 'SUCCESS',
    createdAt: '2026-10-24T07:16:28Z',
    expiresAt: null,
  },
];

describe('PaymentDataTable', () => {
  it('renders order rows and triggers reconcile on click', async () => {
    const user = userEvent.setup();
    const onReconcile = vi.fn();
    const onPageChange = vi.fn();

    renderWithProviders(
      <PaymentDataTable
        data={mockOrders}
        page={0}
        totalPages={1}
        onPageChange={onPageChange}
        onReconcile={onReconcile}
      />
    );

    expect(screen.getByText('ord-pending-1')).toBeInTheDocument();
    expect(screen.getByText('ord-success-2')).toBeInTheDocument();

    const buttons = screen.getAllByRole('button', { name: /Reconcile/ });
    expect(buttons).toHaveLength(2);
    expect(buttons[0]).toBeEnabled();
    expect(buttons[1]).toBeDisabled();

    await user.click(buttons[0]);
    expect(onReconcile).toHaveBeenCalledWith(mockOrders[0]);
  });

  it('labels PayPal Live and Sandbox orders, USD minor units, and manual review alerts', () => {
    renderWithProviders(
      <PaymentDataTable
        data={[
          mockOrders[0],
          { ...mockOrders[1], amount: 100, currency: 'USD', provider: 'PAYPAL', testMode: true },
          {
            ...mockOrders[1],
            id: 'p-3',
            orderId: 'ord-live-3',
            amount: 799,
            currency: 'USD',
            provider: 'PAYPAL',
            testMode: false,
            status: 'REFUNDED',
            needsManualReview: true,
            reviewNote: 'Full refund via PayPal',
          },
        ]}
        page={0}
        totalPages={1}
        onPageChange={vi.fn()}
        onReconcile={vi.fn()}
      />
    );

    expect(screen.getByText('PayPal Sandbox')).toBeInTheDocument();
    expect(screen.getByText('PayPal Live')).toBeInTheDocument();
    expect(screen.getByText('Needs review')).toBeInTheDocument();
    expect(screen.getByText('$1.00')).toBeInTheDocument();
    expect(screen.getByText('$7.99')).toBeInTheDocument();
    expect(screen.getByText(/199,000/)).toBeInTheDocument();
  });

  it('renders empty state when data is empty', () => {
    renderWithProviders(
      <PaymentDataTable
        data={[]}
        page={0}
        totalPages={0}
        onPageChange={vi.fn()}
        onReconcile={vi.fn()}
      />
    );

    expect(screen.getByText('No payment transactions found')).toBeInTheDocument();
  });
});
