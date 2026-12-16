import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { ConditionalResizableContainer } from './ConditionalResizableContainer';

const BOUNDS = { minWidth: 150, maxWidth: 500 };

describe('Dial UI Kit :: ConditionalResizableContainer', () => {
  test('wraps children in a resizable container by default', () => {
    render(
      <ConditionalResizableContainer {...BOUNDS} defaultWidth={260}>
        <div>Panel content</div>
      </ConditionalResizableContainer>,
    );

    expect(screen.getByText('Panel content')).toBeInTheDocument();
    expect(screen.getByRole('separator')).toBeInTheDocument();
  });

  test('renders children on their own when disabled', () => {
    const { container } = render(
      <ConditionalResizableContainer
        {...BOUNDS}
        defaultWidth={260}
        enabled={false}
      >
        <div>Panel content</div>
      </ConditionalResizableContainer>,
    );

    expect(screen.getByText('Panel content')).toBeInTheDocument();
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    // No wrapper element is added around the children.
    expect(container.firstElementChild).toHaveTextContent('Panel content');
    expect(container.childElementCount).toBe(1);
  });

  test('keeps the disabled container mounted with keepMounted', () => {
    const { rerender } = render(
      <ConditionalResizableContainer {...BOUNDS} width={260} keepMounted>
        <div>Panel content</div>
      </ConditionalResizableContainer>,
    );
    const content = screen.getByText('Panel content');

    rerender(
      <ConditionalResizableContainer
        {...BOUNDS}
        width={260}
        keepMounted
        enabled={false}
      >
        <div>Panel content</div>
      </ConditionalResizableContainer>,
    );

    expect(screen.getByText('Panel content')).toBe(content);
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
  });

  test('remounts the children without keepMounted', () => {
    const { rerender } = render(
      <ConditionalResizableContainer {...BOUNDS} width={260}>
        <div>Panel content</div>
      </ConditionalResizableContainer>,
    );
    const content = screen.getByText('Panel content');

    rerender(
      <ConditionalResizableContainer {...BOUNDS} width={260} enabled={false}>
        <div>Panel content</div>
      </ConditionalResizableContainer>,
    );

    expect(screen.getByText('Panel content')).not.toBe(content);
  });
});
