import { useEffect, useRef, type ComponentProps } from 'react';

type Props = Omit<ComponentProps<'dialog'>, 'ref' | 'open' | 'onCancel' | 'onClick' | 'onPointerDown' | 'onPointerCancel'> & {
  onDismiss: () => void;
};

/** Shared native dialog lifecycle and dismissal. Callers retain their busy/draft guards. */
export default function DialogSurface({ onDismiss, ...props }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const returnFocus = useRef(document.activeElement instanceof HTMLElement ? document.activeElement : null);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => {
      node?.close();
      if (returnFocus.current?.isConnected) returnFocus.current.focus();
    };
  }, []);

  function outside(node: HTMLDialogElement, target: EventTarget, x: number, y: number) {
    if (target !== node) return false;
    const bounds = node.getBoundingClientRect();
    return x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom;
  }

  return <dialog {...props} ref={dialog}
    onCancel={event => {
      // A child dialog must never dismiss its parent through a bubbling event.
      if (event.target !== event.currentTarget) return;
      event.preventDefault();
      event.stopPropagation();
      onDismiss();
    }}
    onPointerDown={event => {
      pressedOutside.current = event.button === 0 && outside(event.currentTarget, event.target, event.clientX, event.clientY);
    }}
    onPointerCancel={() => { pressedOutside.current = false; }}
    onClick={event => {
      const dismiss = pressedOutside.current && event.button === 0 && outside(event.currentTarget, event.target, event.clientX, event.clientY);
      pressedOutside.current = false;
      if (dismiss) {
        event.stopPropagation();
        onDismiss();
      }
    }} />;
}
