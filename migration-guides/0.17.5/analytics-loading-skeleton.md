# Migrating the Analytics loading state to a skeleton — v0.17.4 → v0.17.5

## Why this changed

`AnalyticsCard`, `AnalyticsBar`, `AnalyticsBarGroup` and `AnalyticsHistogram` showed an 18 px `Spinner` in place of their data while `isLoading` was set. The design keeps spinners for actions in progress and replaces loading data with a skeleton of its shape, so the layout does not jump when the data arrives. `isLoading` now draws that skeleton, with the kit's skeleton timing and announcement.

## What changed

| Before                                                           | After                                                                                                                              |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| A `Spinner` (`role="status"`, named "Loading") replaced the data | A skeleton of the data: the value bar, the bar outlines, or the histogram columns                                                  |
| The spinner appeared at once                                     | The skeleton is drawn only when loading outlasts `SKELETON_DELAY_MS` (400 ms); before that, nothing is drawn but the space is held |
| The data appeared as soon as `isLoading` turned `false`          | A drawn skeleton stays at least `SKELETON_MIN_DURATION_MS` (500 ms), then the data fades in                                        |
| The spinner's name was always "Loading"                          | `loadingLabel` (default `'Loading'`) is announced from a live region once the skeleton is drawn; `''` announces nothing            |
| `AnalyticsCard` widened its gap while loading                    | The card keeps its height: the value skeleton holds the value's line height                                                        |
| `AnalyticsBarGroup` showed one spinner                           | One outline per entry of `data`, or three when it has none yet                                                                     |
| `AnalyticsHistogram` hid the whole chart                         | The interval labels stay; one skeleton column per band                                                                             |

Titles, compare titles, the accordion header and `error` behave as before; `error` still wins over `isLoading`.

## Step-by-step migration

### 1. Find all usages

```bash
# Every Analytics component; check each one that passes `isLoading`
grep -rnE "<Analytics(Card|Bar|BarGroup|Histogram)\b" src/
```

### 2. Translate the announcement

Pass the loading text in the consumer's language, or `''` when the page already announces the load once for all its charts:

```tsx
<AnalyticsCard
  title={t('Total requests')}
  value={requests}
  isLoading={isLoading}
  loadingLabel={t('Loading requests')}
/>
```

Do not add a `Spinner` next to the component for the same load.

### 3. Update tests

A test that found the spinner by role and name, or read the value right after `isLoading` turned `false`, needs fake timers:

**Before:**

```tsx
render(<AnalyticsCard title="Requests" isLoading />);
expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
```

**After:**

```tsx
import {
  SKELETON_DELAY_MS,
  SKELETON_MIN_DURATION_MS,
} from '@epam/ai-dial-ui-kit';

vi.useFakeTimers();
const { rerender } = render(<AnalyticsCard title="Requests" isLoading />);
act(() => vi.advanceTimersByTime(SKELETON_DELAY_MS));
expect(screen.getByRole('status')).toHaveTextContent('Loading');

// When the load ends, the value appears after the minimum display time.
rerender(<AnalyticsCard title="Requests" value="12,480" />);
act(() => vi.advanceTimersByTime(SKELETON_MIN_DURATION_MS));
expect(screen.getByText('12,480')).toBeInTheDocument();
```

### 4. Verify

```bash
npm run typecheck
npm run test
```

## Notes

- A load that ends within `SKELETON_DELAY_MS` draws no skeleton and announces nothing, so a fast response does not flash.
- Visual snapshots of the loading state change.
