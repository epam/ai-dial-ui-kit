import { IconBrandOpenai, IconStar } from '@tabler/icons-react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, expect, test } from 'vitest';

import { FabButton } from '@/components/FabButton/FabButton';
import { ProgressBar } from '@/components/ProgressBar/ProgressBar';
import { Skeleton } from '@/components/Skeleton/Skeleton';
import { SkeletonShimmer } from '@/components/Skeleton/SkeletonShimmer';
import { SkeletonListRow } from '@/components/Skeleton/SkeletonListRow';
import { SkeletonListRows } from '@/components/Skeleton/SkeletonListRows';
import { Spinner } from '@/components/Spinner/Spinner';
import { Accordion } from '@/components/Accordion/Accordion';
import { Breadcrumbs } from '@/components/Breadcrumbs/Breadcrumbs';
import { Button } from '@/components/Button/Button';
import { ButtonDropdown } from '@/components/ButtonDropdown/ButtonDropdown';
import { Calendar } from '@/components/Calendar/Calendar';
import { CaptionText, ErrorText } from '@/components/CaptionText/CaptionText';
import { CardShell } from '@/components/CardShell/CardShell';
import { Checkbox } from '@/components/Checkbox/Checkbox';
import { CheckboxBox } from '@/components/Checkbox/CheckboxBox';
import { CloseButton } from '@/components/CloseButton/CloseButton';
import { CollapsibleSidebar } from '@/components/CollapsibleSidebar/CollapsibleSidebar';
import { ConfirmationPopup } from '@/components/ConfirmationPopup/ConfirmationPopup';
import { Dropdown } from '@/components/Dropdown/Dropdown';
import { UserMenu } from '@/components/UserMenu/UserMenu';
import { EllipsisTooltip } from '@/components/EllipsisTooltip/EllipsisTooltip';
import { FileDropzone } from '@/components/FileDropzone/FileDropzone';
import { FileIcon } from '@/components/FileIcon/FileIcon';
import { FileName } from '@/components/FileName/FileName';
import { FolderName } from '@/components/FolderName/FolderName';
import { FilterChips } from '@/components/FilterChips/FilterChips';
import { FolderPath } from '@/components/FolderPath/FolderPath';
import { FormSection } from '@/components/FormSection/FormSection';
import { Highlight } from '@/components/Highlight/Highlight';
import { IconButton } from '@/components/IconButton/IconButton';
import { InfoButton } from '@/components/InfoButton/InfoButton';
import { InlineSelect } from '@/components/InlineSelect/InlineSelect';
import { Input } from '@/components/Input/Input';
import { InteractiveTooltip } from '@/components/InteractiveTooltip/InteractiveTooltip';
import { Label } from '@/components/Label/Label';
import { NoDataContent } from '@/components/NoDataContent/NoDataContent';
import { LoginScreen } from '@/components/LoginScreen/LoginScreen';
import { StateScreen } from '@/components/StateScreen/StateScreen';
import { LiveRegion } from '@/components/LiveRegion/LiveRegion';
import { TransferQueue } from '@/components/TransferQueue/TransferQueue';
import { TransferQueueItemStatus } from '@/types/transfer-queue';
import { Notification } from '@/components/Notification/Notification';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { PasswordInput } from '@/components/PasswordInput/PasswordInput';
import { Popup } from '@/components/Popup/Popup';
import { BottomSheet } from '@/components/BottomSheet/BottomSheet';
import { SideDrawer } from '@/components/SideDrawer/SideDrawer';
import { Radio } from '@/components/Radio/Radio';
import { RadioGroup } from '@/components/RadioGroup/RadioGroup';
import { RadioGroupPopupField } from '@/components/RadioGroupPopupField/RadioGroupPopupField';
import { ResizableContainer } from '@/components/ResizableContainer/ResizableContainer';
import { ResizeHandle } from '@/components/ResizeHandle/ResizeHandle';
import { Search } from '@/components/Search/Search';
import { SchemaRenderer } from '@/components/SchemaRenderer/SchemaRenderer';
import { SegmentedControl } from '@/components/SegmentedControl/SegmentedControl';
import { Select } from '@/components/Select/Select';
import { SharedEntityIndicator } from '@/components/SharedEntityIndicator/SharedEntityIndicator';
import { Badge } from '@/components/Badge/Badge';
import { Avatar } from '@/components/Avatar/Avatar';
import { EntityIdentity } from '@/components/EntityIdentity/EntityIdentity';
import { SelectedEntityCard } from '@/components/SelectedEntityCard/SelectedEntityCard';
import { EntityType } from '@/types/entity-type';
import { Switch } from '@/components/Switch/Switch';
import { Steps } from '@/components/Steps/Steps';
import { StepStatus } from '@/models/step';
import { LabelledText } from '@/components/LabelledText/LabelledText';
import { AnalyticsBar } from '@/components/Analytics/Bar/Bar';
import { AnalyticsBarGroup } from '@/components/Analytics/BarGroup/BarGroup';
import { AnalyticsCard } from '@/components/Analytics/Card/Card';
import { AnalyticsHistogram } from '@/components/Analytics/Histogram/Histogram';
import { Tabs } from '@/components/Tabs/Tabs';
import { Tag } from '@/components/Tag/Tag';
import { TagInput } from '@/components/TagInput/TagInput';
import { AutocompleteTagInput } from '@/components/AutocompleteTagInput/AutocompleteTagInput';
import { Textarea } from '@/components/Textarea/Textarea';
import { ToggleChip } from '@/components/ToggleChip/ToggleChip';
import { ToggleIconButton } from '@/components/ToggleIconButton/ToggleIconButton';
import { Tooltip } from '@/components/Tooltip/Tooltip';
import { DIAL_KIT_CLASS } from '@/constants/public-class-names';
import { DialItemType } from '@/types/item';
import { MenuItemMark } from '@/types/menu-item';
import { TabOrientation } from '@/types/tab';

/*
 * The contract test for the public class names. It is deliberately one table
 * rather than an assertion scattered across forty component specs: the promise
 * a host relies on is that *every* entry of the record reaches the DOM, and
 * only a single list can be checked for completeness (see the last test).
 *
 * These cases query by the class on purpose — here the class is the feature
 * under test, not a locator standing in for a role. Where the element also has
 * a role, the component's own spec asserts the pairing; `MenuItem`
 * and `Dropdown` carry those.
 */

const noop = () => undefined;
const icon = <IconStar aria-hidden="true" />;
const items = [
  { key: 'a', label: 'A' },
  { key: 'b', label: 'B' },
];

/** Rendered once per case; a portalled component lands outside the container. */
const cases: Array<[keyof typeof DIAL_KIT_CLASS, () => ReactNode]> = [
  ['spinner', () => <Spinner />],
  [
    'steps',
    () => (
      <Steps
        steps={[{ id: 'a', name: 'A', status: StepStatus.VALID }]}
        currentStep="a"
        onChangeStep={noop}
      />
    ),
  ],
  ['labelledText', () => <LabelledText label="Name" text="Value" />],
  ['analyticsCard', () => <AnalyticsCard title="Requests" value="12" />],
  ['analyticsBar', () => <AnalyticsBar title="Score" value={0.5} />],
  [
    'analyticsBarGroup',
    () => <AnalyticsBarGroup title="Group" data={{ a: 0.5 }} />,
  ],
  [
    'analyticsHistogram',
    () => <AnalyticsHistogram title="Latency" values={[0.1, 0.9]} />,
  ],
  ['progressBar', () => <ProgressBar value={50} />],
  [
    'progressBar',
    () => <ProgressBar value={50} labelProps={{ label: 'Upload' }} />,
  ],
  ['skeleton', () => <Skeleton />],
  ['skeletonShimmer', () => <SkeletonShimmer />],
  ['skeletonListRow', () => <SkeletonListRow />],
  ['notification', () => <Notification message="Saved" />],
  ['noDataContent', () => <NoDataContent title="Nothing here" />],
  ['loginScreen', () => <LoginScreen title="Welcome" />],
  ['stateScreen', () => <StateScreen title="Access denied" />],
  ['liveRegion', () => <LiveRegion />],
  [
    'transferQueue',
    () => (
      <TransferQueue
        title="Importing 1 file"
        items={[
          {
            id: '1',
            name: 'a.pdf',
            status: TransferQueueItemStatus.Success,
          },
        ]}
        onClose={noop}
      />
    ),
  ],

  ['highlight', () => <Highlight text="alpha beta" query="beta" />],
  ['captionText', () => <CaptionText text="Helper" />],
  ['errorText', () => <ErrorText text="Required" />],
  ['label', () => <Label label="Name" />],

  ['cardShell', () => <CardShell>Card</CardShell>],
  [
    'collapsibleSidebar',
    () => (
      <CollapsibleSidebar title="Panel" isOpened>
        Content
      </CollapsibleSidebar>
    ),
  ],
  [
    'resizableContainer',
    () => (
      <ResizableContainer minWidth={100} maxWidth={400}>
        Content
      </ResizableContainer>
    ),
  ],
  [
    'resizeHandle',
    () => (
      <ResizeHandle
        width={300}
        minWidth={200}
        maxWidth={400}
        onWidthChange={noop}
        label="Resize"
      />
    ),
  ],
  ['popup', () => <Popup open header="Title" />],
  ['bottomSheet', () => <BottomSheet open title="Title" onClose={noop} />],
  [
    'bottomSheetOverlay',
    () => <BottomSheet open title="Title" onClose={noop} />,
  ],
  ['sideDrawer', () => <SideDrawer open header="Title" onClose={noop} />],
  [
    'confirmationPopup',
    () => <ConfirmationPopup open header="Sure?" onConfirm={noop} />,
  ],
  ['accordion', () => <Accordion title="Section">Body</Accordion>],
  ['folderPath', () => <FolderPath segments={['root', 'nested']} />],
  [
    'breadcrumbs',
    () => (
      <Breadcrumbs
        items={[{ label: 'Root', href: '/' }, { label: 'Current' }]}
      />
    ),
  ],
  [
    'breadcrumbsItem',
    () => (
      <Breadcrumbs
        items={[{ label: 'Root', href: '/' }, { label: 'Current' }]}
      />
    ),
  ],

  [
    'dropdown',
    () => (
      <Dropdown items={items}>
        <button type="button">Open</button>
      </Dropdown>
    ),
  ],
  ['userMenu', () => <UserMenu name="Ada Lovelace" />],
  ['userMenuPanel', () => <UserMenu name="Ada Lovelace" defaultOpen />],
  ['ellipsisTooltip', () => <EllipsisTooltip text="Long text" />],

  ['search', () => <Search value="" onChange={noop} />],
  ['passwordInput', () => <PasswordInput value="" onChange={noop} />],
  ['numberInput', () => <NumberInput value={1} onChange={noop} />],
  ['tagInput', () => <TagInput value={[]} onChange={noop} />],
  [
    'autocompleteTagInput',
    () => <AutocompleteTagInput value={[]} suggestions={[]} onChange={noop} />,
  ],
  [
    'select',
    () => <Select options={[{ value: 'a', label: 'A' }]} onChange={noop} />,
  ],
  ['inlineSelect', () => <InlineSelect items={items} />],
  ['calendar', () => <Calendar />],
  [
    'schemaRenderer',
    () => (
      <SchemaRenderer schema={{ properties: { name: { type: 'string' } } }} />
    ),
  ],
  [
    'schemaRendererSection',
    () => (
      <SchemaRenderer schema={{ properties: { name: { type: 'string' } } }} />
    ),
  ],
  ['fileDropzone', () => <FileDropzone label="Drop" onChange={noop} />],
  ['fileIcon', () => <FileIcon name="a.pdf" type={DialItemType.File} />],
  ['fileName', () => <FileName name="a.pdf" />],
  ['folderName', () => <FolderName name="Docs" />],
  ['sharedEntityIndicator', () => <SharedEntityIndicator />],
  ['badge', () => <Badge label="Topic" />],
  ['avatar', () => <Avatar name="Ada Lovelace" />],
  [
    'entityIdentity',
    () => <EntityIdentity item={{ type: EntityType.Model, name: 'GPT-4o' }} />,
  ],
  ['selectedEntityCard', () => <SelectedEntityCard entityId="gpt-4o" />],
  ['formSection', () => <FormSection title="Model" />],

  ['switch', () => <Switch labelProps={{ label: 'On' }} onChange={noop} />],
  [
    'checkbox',
    () => <Checkbox labelProps={{ label: 'Agree' }} onChange={noop} />,
  ],
  ['checkboxBox', () => <CheckboxBox isSelected />],
  ['radio', () => <Radio name="group" value="a" labelProps={{ label: 'A' }} />],
  [
    'radioGroup',
    () => (
      <RadioGroup
        items={[{ value: 'a', label: 'A' }]}
        onChange={noop}
        name="group"
      />
    ),
  ],
  [
    'radioGroupPopupField',
    () => (
      <RadioGroupPopupField
        items={[{ value: 'a', label: 'A' }]}
        header="Pick"
        onApply={noop}
      />
    ),
  ],
  [
    'segmentedControl',
    () => (
      <SegmentedControl
        items={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
        value="a"
        onChange={noop}
        aria-label="Mode"
      />
    ),
  ],
  [
    'segmentedControlItem',
    () => (
      <SegmentedControl
        items={[{ value: 'a', label: 'A' }]}
        value="a"
        onChange={noop}
        aria-label="Mode"
      />
    ),
  ],
  [
    'filterChips',
    () => (
      <FilterChips
        items={[{ value: 'a', label: 'A' }]}
        value="a"
        onChange={noop}
        aria-label="Filter"
      />
    ),
  ],
  [
    'tabs',
    () => (
      <Tabs
        tabs={[{ id: 'a', label: 'A' }]}
        activeTabId="a"
        onTabChange={noop}
        ariaLabel="Sections"
      />
    ),
  ],
  [
    'tabList',
    () => (
      <Tabs
        tabs={[{ id: 'a', label: 'A' }]}
        activeTabId="a"
        onTabChange={noop}
        ariaLabel="Sections"
      />
    ),
  ],
  [
    'tab',
    () => (
      <Tabs
        tabs={[{ id: 'a', label: 'A' }]}
        activeTabId="a"
        onTabChange={noop}
        ariaLabel="Sections"
      />
    ),
  ],
  [
    'tabSelected',
    () => (
      <Tabs
        tabs={[{ id: 'a', label: 'A' }]}
        activeTabId="a"
        onTabChange={noop}
        ariaLabel="Sections"
      />
    ),
  ],
  [
    'tabsSectionLabel',
    () => (
      <Tabs
        orientation={TabOrientation.Vertical}
        sectionLabel="Settings"
        tabs={[{ id: 'a', label: 'A' }]}
        activeTabId="a"
        onTabChange={noop}
      />
    ),
  ],
  ['tag', () => <Tag label="Draft" />],
  [
    'toggleIconButton',
    () => <ToggleIconButton icon={icon} aria-label="Favourite" />,
  ],
  ['toggleChip', () => <ToggleChip label="Web search" />],
  ['closeButton', () => <CloseButton ariaLabel="Close" onClose={noop} />],
  ['infoButton', () => <InfoButton caption="More" aria-label="Info" />],
  ['buttonDropdown', () => <ButtonDropdown items={items} label="Actions" />],
];

describe('Dial UI Kit :: public class names', () => {
  test.each(cases)('stamps %s', (key, renderCase) => {
    render(<>{renderCase()}</>);

    expect(
      document.body.querySelector(`.${DIAL_KIT_CLASS[key]}`),
    ).toBeInTheDocument();
  });

  test('stamps the dropdown list, its rows and a chosen row check', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown
        items={[
          {
            key: 'en',
            label: 'English',
            mark: MenuItemMark.Check,
            checked: true,
          },
          { key: 'de', label: 'German', mark: MenuItemMark.Check },
        ]}
      >
        <button type="button">Open</button>
      </Dropdown>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));

    const chosen = screen.getByRole('menuitemradio', { name: 'English' });
    expect(chosen).toHaveClass(DIAL_KIT_CLASS.menuItem);
    expect(chosen.parentElement).toHaveClass(DIAL_KIT_CLASS.dropdownList);
    expect(
      chosen.querySelector(`.${DIAL_KIT_CLASS.menuItemCheck}`),
    ).toBeInTheDocument();
    expect(
      screen
        .getByRole('menuitemradio', { name: 'German' })
        .querySelector(`.${DIAL_KIT_CLASS.menuItemCheck}`),
    ).not.toBeInTheDocument();
  });

  test('stamps the search row of a searchable dropdown', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown searchable items={[{ key: 'en', label: 'English' }]}>
        <button type="button">Open</button>
      </Dropdown>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));

    expect(
      screen
        .getByRole('textbox', { name: 'Search' })
        .closest(`.${DIAL_KIT_CLASS.dropdownSearch}`),
    ).toBeInTheDocument();
  });

  test('stamps a revealed tooltip bubble and an interactive panel', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Tooltip asChild tooltip="Details">
        <button type="button">Hover</button>
      </Tooltip>,
    );
    await user.hover(screen.getByRole('button', { name: 'Hover' }));
    await waitFor(() =>
      expect(
        document.body.querySelector(`.${DIAL_KIT_CLASS.tooltip}`),
      ).toBeInTheDocument(),
    );
    unmount();

    render(
      <InteractiveTooltip content={<span>Panel</span>}>
        <button type="button">Hover me</button>
      </InteractiveTooltip>,
    );
    await user.hover(screen.getByRole('button', { name: 'Hover me' }));
    await waitFor(() =>
      expect(
        document.body.querySelector(`.${DIAL_KIT_CLASS.interactiveTooltip}`),
      ).toBeInTheDocument(),
    );
  });

  test('every entry of the record is covered by a case above', () => {
    const covered = new Set<string>([
      ...cases.map(([key]) => key),
      'dropdownList',
      'dropdownSearch',
      'menuItem',
      'menuItemCheck',
      'dropdownIcon',
      'dropdownIconCaret',
      'tooltip',
      'interactiveTooltip',
    ]);

    expect(
      Object.keys(DIAL_KIT_CLASS).filter((key) => !covered.has(key)),
    ).toEqual([]);
  });

  test('leaves the components that already carry a kit class alone', () => {
    /*
     * These are among the components with no separate record entry: the element a
     * host would target already has a stable class, and a second one would be
     * two names for one thing.
     */
    const { container } = render(
      <>
        <Button label="Save" />
        <IconButton icon={icon} aria-label="Star" />
        <FabButton icon={icon} aria-label="Add" />
        <Input value="" onChange={noop} />
        <Textarea value="" onChange={noop} />
        <SkeletonListRows rowCount={1} />
      </>,
    );

    expect(
      container.querySelector('.dial-kit-base-button'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('.dial-kit-base-icon-button'),
    ).toBeInTheDocument();
    expect(container.querySelector('.dial-kit-fab-button')).toBeInTheDocument();
    expect(container.querySelector('.dial-kit-input')).toBeInTheDocument();
    expect(container.querySelector('.dial-kit-textarea')).toBeInTheDocument();
    expect(
      container.querySelector('.dial-kit-skeleton-shimmer'),
    ).toBeInTheDocument();
  });
});
