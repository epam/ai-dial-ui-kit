import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  SKELETON_DELAY_MS,
  SKELETON_MIN_DURATION_MS,
} from '@/hooks/use-skeleton-timing';
import { EntityType } from '@/types/entity-type';
import { SelectedEntityCard } from './SelectedEntityCard';

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

const model = {
  type: EntityType.Model,
  name: 'Google Gemini Flash',
  version: '1.0.3',
};

describe('Dial UI Kit :: SelectedEntityCard', () => {
  test('shows the selected entity as a level-4 heading', () => {
    render(<SelectedEntityCard entityId="gemini-flash" item={model} />);

    expect(
      screen.getByRole('heading', { level: 4, name: 'Google Gemini Flash' }),
    ).toBeInTheDocument();
  });

  test('shows the type label unless showType is false', () => {
    const { rerender } = render(
      <SelectedEntityCard
        entityId="gemini-flash"
        item={model}
        labels={{ type: 'Model' }}
      />,
    );
    expect(screen.getByText('Model')).toBeVisible();

    rerender(
      <SelectedEntityCard
        entityId="gemini-flash"
        item={model}
        labels={{ type: 'Model' }}
        showType={false}
      />,
    );
    expect(screen.queryByText('Model')).toBeNull();
  });

  test('shows the details under the name', () => {
    render(
      <SelectedEntityCard
        entityId="gemini-flash"
        item={model}
        details="Effort: high"
      />,
    );

    expect(screen.getByText('Effort: high')).toBeInTheDocument();
  });

  test('shows the raw id, with its details, when the catalog does not list it', () => {
    render(
      <SelectedEntityCard entityId="my-deployment" details="Effort: high" />,
    );

    expect(screen.getByText('my-deployment')).toBeInTheDocument();
    expect(screen.getByText('Effort: high')).toBeInTheDocument();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  test('shows a skeleton instead of the entity while loading', () => {
    render(
      <SelectedEntityCard entityId="gemini-flash" item={model} isLoading />,
    );

    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.queryByText('gemini-flash')).toBeNull();
  });

  test('shows the placeholder when nothing is selected, even while loading', () => {
    const { container } = render(
      <SelectedEntityCard
        entityId=""
        isLoading
        labels={{ placeholder: 'Select model' }}
      />,
    );

    expect(screen.getByText('Select model')).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });

  describe('skeleton timing', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    test('holds the space without announcing during the delay', () => {
      const { container } = render(
        <SelectedEntityCard entityId="gemini-flash" item={model} isLoading />,
      );

      expect(container.querySelector('[aria-busy="true"]')).toHaveClass(
        'invisible',
      );
      expect(screen.getByRole('status')).toHaveTextContent('');
    });

    test('announces the load once the skeleton is drawn', () => {
      const { container } = render(
        <SelectedEntityCard entityId="gemini-flash" item={model} isLoading />,
      );
      advance(SKELETON_DELAY_MS);

      expect(container.querySelector('[aria-busy="true"]')).not.toHaveClass(
        'invisible',
      );
      expect(screen.getByRole('status')).toHaveTextContent('Loading');
    });

    test('announces the translated label, or nothing for an empty one', () => {
      const { rerender } = render(
        <SelectedEntityCard
          entityId="gemini-flash"
          item={model}
          isLoading
          labels={{ loading: 'Loading model' }}
        />,
      );
      advance(SKELETON_DELAY_MS);
      expect(screen.getByRole('status')).toHaveTextContent('Loading model');

      rerender(
        <SelectedEntityCard
          entityId="gemini-flash"
          item={model}
          isLoading
          labels={{ loading: '' }}
        />,
      );
      expect(screen.getByRole('status')).toHaveTextContent('');
    });

    test('fades the entity in once the skeleton has been shown long enough', () => {
      const { rerender } = render(
        <SelectedEntityCard entityId="gemini-flash" item={model} isLoading />,
      );
      advance(SKELETON_DELAY_MS);
      rerender(<SelectedEntityCard entityId="gemini-flash" item={model} />);

      expect(screen.queryByRole('heading')).toBeNull();
      advance(SKELETON_MIN_DURATION_MS);
      const heading = screen.getByRole('heading', {
        name: 'Google Gemini Flash',
      });
      expect(
        heading.closest('.motion-safe\\:animate-skeleton-reveal'),
      ).not.toBeNull();
      expect(screen.queryByRole('status')).toBeNull();
    });
  });

  test('falls back to an English placeholder', () => {
    render(<SelectedEntityCard entityId="" />);

    expect(screen.getByText('Not selected')).toBeInTheDocument();
  });

  test('shows the error under the card and turns its border red', () => {
    const { container } = render(
      <SelectedEntityCard entityId="" error="No model" />,
    );

    expect(screen.getByText('No model')).toBeInTheDocument();
    expect(
      container.querySelector('.dial-kit-selected-entity-card'),
    ).toHaveClass('border-error');
  });

  test('dims the card when disabled', () => {
    const { container } = render(
      <SelectedEntityCard entityId="gemini-flash" item={model} isDisabled />,
    );

    expect(
      container.querySelector('.dial-kit-selected-entity-card'),
    ).toHaveClass('opacity-50');
  });
});
