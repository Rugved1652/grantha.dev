'use client';

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';
import { Button, type ButtonProps } from '../Button';
import { cn } from '../../utils';

interface ModalProps {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
}

interface ModalContextType {
  open: boolean;
  setOpen: (value: boolean) => void;
  titleId: string;
  closeOnOverlayClick: boolean;
  closeOnEscape: boolean;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) throw Error('Modal compound components must be used within Modal.');
  return context;
};

const ModalRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
  closeOnOverlayClick = true,
  closeOnEscape = true,
}: ModalProps) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const titleId = useId();
  const setOpen = useCallback(
    (value: boolean) => {
      if (!isControlled) setInternalOpen(value);
      onOpenChange?.(value);
    },
    [isControlled, onOpenChange]
  );
  return (
    <ModalContext.Provider value={{ open, setOpen, titleId, closeOnOverlayClick, closeOnEscape }}>
      {children}
    </ModalContext.Provider>
  );
};

const ModalTrigger = ({ onClick, ...props }: ButtonProps) => {
  const { open, setOpen } = useModal();
  return (
    <Button
      variant="plain"
      aria-expanded={open}
      aria-haspopup="dialog"
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setOpen(true);
      }}
    />
  );
};

type ContentProps = Pick<
  ComponentProps<'dialog'>,
  'children' | 'className' | 'aria-label' | 'aria-describedby'
>;

// React detaches the ref before removing the dialog. Closing it while it is
// still connected lets the browser restore focus, including for Ctrl+K.
const showDialog = (dialog: HTMLDialogElement | null) => {
  if (!dialog) return;
  dialog.showModal();
  return () => dialog.close();
};

const ModalContent = (props: ContentProps) => {
  const { open, setOpen, titleId, closeOnOverlayClick, closeOnEscape } = useModal();
  if (!open) return null;
  return (
    <dialog
      {...props}
      ref={showDialog}
      data-vayu="modal"
      aria-labelledby={props['aria-label'] ? undefined : titleId}
      onClick={(event) => {
        if (closeOnOverlayClick && event.target === event.currentTarget) setOpen(false);
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (closeOnEscape) setOpen(false);
      }}
      onClose={(event) => {
        if (!event.currentTarget.open && event.currentTarget.isConnected) setOpen(false);
      }}
    />
  );
};

const ModalTitle = ({ className, ...props }: ComponentProps<'h2'>) => {
  const { titleId } = useModal();
  return (
    <h2
      {...props}
      id={titleId}
      className={cn('text-lg font-semibold font-primary text-elevated-content', className)}
    />
  );
};

const ModalClose = ({ onClick, children, ...props }: ButtonProps) => {
  const { setOpen } = useModal();
  return (
    <Button
      variant="plain"
      aria-label={children ? undefined : 'Close'}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setOpen(false);
      }}
    >
      {children ?? <X size={19} aria-hidden="true" />}
    </Button>
  );
};

export const Modal = Object.assign(ModalRoot, {
  Trigger: ModalTrigger,
  Content: ModalContent,
  Title: ModalTitle,
  Close: ModalClose,
});
