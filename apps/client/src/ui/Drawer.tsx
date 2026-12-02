import { Drawer as BaseDrawer } from '@base-ui/react/drawer';
import { IconX } from '@tabler/icons-react';
import type { ReactNode } from 'react';

type Props = {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Panel sliding from the right, over the page, built on Base UI: focus trap, Escape, outside click,
 * swipe to close and scroll lock included.
 */
export function Drawer({ open, title, description, onClose, children }: Props) {
  return (
    <BaseDrawer.Root open={open} onOpenChange={(next) => !next && onClose()} swipeDirection="right">
      <BaseDrawer.Portal>
        <BaseDrawer.Backdrop className="fixed inset-0 z-50 bg-black/30 backdrop-blur-xs transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <BaseDrawer.Viewport className="fixed inset-0 z-50 flex justify-end">
          <BaseDrawer.Popup className="border-gray-2 flex h-full w-full max-w-[560px] translate-x-[var(--drawer-swipe-movement-x,0px)] flex-col overscroll-contain border-l bg-white text-black shadow-lg transition-transform duration-200 data-[ending-style]:translate-x-full data-[starting-style]:translate-x-full">
            <header className="border-gray-2 flex items-start justify-between gap-4 border-b px-5 py-4">
              <div className="min-w-0">
                <BaseDrawer.Title className="text-lg font-medium">{title}</BaseDrawer.Title>
                {description && (
                  <BaseDrawer.Description className="text-gray-7 mt-1 text-sm">
                    {description}
                  </BaseDrawer.Description>
                )}
              </div>
              <BaseDrawer.Close
                aria-label="Close"
                className="text-gray-7 hover:bg-gray-1 inline-flex size-8 shrink-0 items-center justify-center rounded-sm transition-colors hover:text-black"
              >
                <IconX aria-hidden size={18} stroke={1.5} />
              </BaseDrawer.Close>
            </header>
            <BaseDrawer.Content className="flex-1 overflow-y-auto px-5 py-4">
              {children}
            </BaseDrawer.Content>
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}
