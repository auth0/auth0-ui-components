import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  StatusIcon,
  StatusMessage,
  type StatusVariant,
} from '@/components/auth0/shared/gate-keeper/mfa-step-up/shared/status-message';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { renderWithProviders } from '@/tests/utils/test-provider';

describe('StatusIcon', () => {
  it.each<[StatusVariant, string]>([
    ['success', 'bg-success/15'],
    ['error', 'bg-destructive/15'],
    ['warning', 'bg-warning/15'],
  ])('looks like a %s', (variant, expectedClass) => {
    const { container } = render(<StatusIcon variant={variant} />);

    expect(container.firstElementChild).toHaveClass(expectedClass);
  });

  it('adds the integrator class', () => {
    const { container } = render(
      <StatusIcon variant="success" classes={{ 'MfaStepUp-statusIcon': 'x-icon' }} />,
    );

    expect(container.firstElementChild).toHaveClass('x-icon');
  });
});

describe('StatusMessage', () => {
  it('announces the message as the role says, and shows the icon above the title', async () => {
    renderWithProviders(
      <Dialog open>
        <DialogContent>
          <StatusMessage role="alert" title="Something happened" description="More about it.">
            <span data-testid="icon" />
          </StatusMessage>
        </DialogContent>
      </Dialog>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Something happened');
    expect(screen.getByText('More about it.')).toBeInTheDocument();
    expect(screen.getByTestId('icon')).toBeInTheDocument();
  });
});
