import { motion } from 'framer-motion';
import type { HTMLMotionProps } from 'framer-motion';

type Variant = { variant?: 'primary' | 'secondary' };
type ButtonProps = HTMLMotionProps<'button'> & Variant & { href?: never };
type LinkProps = HTMLMotionProps<'a'> & Variant & { href: string };

const styles = {
  primary: 'border-[#D7A909] bg-lego-yellow shadow-[0_3px_0_#BF9508,inset_0_1px_0_#FFDF6A] hover:bg-[#FFD334]',
  secondary: 'border-gray-200 bg-white shadow-[0_2px_0_#E5E7EB] hover:border-gray-300 hover:bg-slate-50',
};

export function LegoButton(props: ButtonProps | LinkProps) {
  const { variant = 'secondary', className = '', children } = props;
  const classes = 'pointer-events-auto relative inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-center text-sm font-semibold text-ink-primary transition-colors disabled:cursor-wait disabled:opacity-65 ' + styles[variant] + ' ' + className;
  const content = (
    <>
      {variant === 'primary' && (
        <span aria-hidden="true" className="pointer-events-none absolute -top-[4px] left-1/2 flex -translate-x-1/2 gap-[5px]">
          {Array.from({ length: 4 }, (_, index) => (
            <span key={index} className="h-1 w-[9px] rounded-t-[3px] border border-b-0 border-[#D7A909] bg-[#F8CD31] shadow-[inset_0_1px_0_#FFE884]" />
          ))}
        </span>
      )}
      {children}
    </>
  );

  if (typeof props.href === 'string') {
    const { variant: _variant, ...linkProps } = props;
    return <motion.a {...linkProps} className={classes} whileTap={{ y: 2 }}>{content}</motion.a>;
  }

  const { variant: _variant, ...buttonProps } = props;
  return <motion.button type="button" {...buttonProps} className={classes} whileTap={{ y: 2 }}>{content}</motion.button>;
}
