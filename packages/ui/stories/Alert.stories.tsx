import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Alert,
  type AlertSeverity,
  type AlertVariant,
} from '@/ui/components/Alert';
import { Button } from '@/ui/components/Button';

const severities = [
  'neutral',
  'info',
  'success',
  'warning',
  'error',
] satisfies readonly AlertSeverity[];
const variants = ['soft', 'outlined', 'filled'] satisfies readonly AlertVariant[];

const meta = {
  title: 'Components/Alert',
  component: Alert,
  tags: ['autodocs'],
  args: {
    children: 'This is an alert message.',
    severity: 'info',
    variant: 'soft',
  },
} satisfies Meta<typeof Alert>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {variants.map((variant) => (
        <div className="flex flex-col gap-3" key={variant}>
          <p className="font-medium text-muted-foreground text-sm capitalize">
            {variant}
          </p>
          <div className="flex flex-col gap-2">
            {severities.map((severity) => (
              <Alert
                key={`${variant}-${severity}`}
                severity={severity}
                title={`${severity[0].toUpperCase()}${severity.slice(1)} notice`}
                variant={variant}
              >
                Status explanation for {severity} ({variant}).
              </Alert>
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
};

export const WithAction: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Alert
        action={
          <Button color="inherit" size="s" type="button" variant="text">
            Learn more
          </Button>
        }
        severity="neutral"
        title="Draft product"
        variant="soft"
      >
        Cannot be supplied or sold. Variants must remain Draft until this
        product is active.
      </Alert>
      <Alert
        action={
          <Button color="primary" size="s" type="button" variant="contained">
            Activate
          </Button>
        }
        severity="neutral"
        variant="soft"
      >
        <strong>Draft.</strong> Activate this product when ready.
      </Alert>
    </div>
  ),
};

export const WithCloseButton: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Alert
        onClose={() => undefined}
        severity="info"
        title="Dismissible notice"
        variant="soft"
      >
        You can dismiss this alert using the close button.
      </Alert>
      <Alert onClose={() => undefined} severity="success" variant="outlined">
        Changes were saved successfully.
      </Alert>
    </div>
  ),
};

export const WithActionAndCloseButton: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <Alert
        action={
          <Button color="inherit" size="s" type="button" variant="outlined">
            Undo
          </Button>
        }
        onClose={() => undefined}
        severity="warning"
        title="Unsaved changes"
        variant="soft"
      >
        Some edits have not been applied yet.
      </Alert>
      <Alert
        action={
          <Button color="inherit" size="s" type="button" variant="text">
            Retry
          </Button>
        }
        onClose={() => undefined}
        severity="error"
        variant="filled"
      >
        Could not sync catalog changes.
      </Alert>
    </div>
  ),
};
