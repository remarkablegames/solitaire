import { playHoverSound } from 'src/utils';

interface ButtonProps extends React.ComponentProps<'button'> {
  onPointerEnter?: React.PointerEventHandler<HTMLButtonElement>;
}

export function Button({ disabled, onPointerEnter, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' && !disabled) {
          playHoverSound();
        }

        onPointerEnter?.(event);
      }}
      type="button"
    />
  );
}
