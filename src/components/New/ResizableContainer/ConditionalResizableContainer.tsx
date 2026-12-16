import type { FC } from 'react';

import {
  ResizableContainer,
  type ResizableContainerProps,
} from './ResizableContainer';

export interface ConditionalResizableContainerProps extends Omit<
  ResizableContainerProps,
  'disabled'
> {
  /** Whether resizing is enabled. Defaults to `true`. */
  enabled?: boolean;
  /**
   * While `enabled` is false, keep the container mounted with resizing off
   * instead of dropping it, so the children keep their state; it then fills
   * its parent's width. Defaults to `false`.
   */
  keepMounted?: boolean;
}

/**
 * Renders its children inside a {@link ResizableContainer} only while `enabled`.
 * aliases: OptionalResize|ConditionalPanel
 * Design system 2.0
 *
 * When `enabled` is false the children are rendered on their own, with no
 * wrapper element and no resize behaviour — useful for a panel that is only
 * resizable while it is expanded. Every other prop is passed straight through;
 * see {@link ResizableContainer} for controlled and uncontrolled sizing, sides
 * and callbacks.
 *
 * Dropping the wrapper remounts the children each time `enabled` changes. Pass
 * `keepMounted` when they must survive the switch — a panel that toggles
 * between a resizable and a full-width layout while showing an iframe — and the
 * disabled container stays in the tree, without a handle, filling its parent.
 *
 * @example
 * ```tsx
 * <ConditionalResizableContainer
 *   enabled={isExpanded}
 *   minWidth={180}
 *   maxWidth={520}
 *   defaultWidth={260}
 * >
 *   <Sidebar />
 * </ConditionalResizableContainer>
 * ```
 *
 * @param [enabled=true] - Whether resizing is enabled.
 * @param [keepMounted=false] - Keep the container, without a handle, while disabled.
 * @param children - Content to render inside the container.
 * @see ResizableContainer
 */
export const ConditionalResizableContainer: FC<
  ConditionalResizableContainerProps
> = ({ enabled = true, keepMounted = false, children, ...rest }) => {
  if (!enabled && !keepMounted) {
    return children;
  }

  return (
    <ResizableContainer {...rest} disabled={!enabled}>
      {children}
    </ResizableContainer>
  );
};
