import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"
import { cn } from "cn"

/** A radio group drawn as one row of buttons, for two or three short options. */
function SegmentedControl<Value extends string | number>({
  className,
  items,
  ...props
}: Omit<RadioGroup.Props<Value>, "children"> & {
  items: { value: Value; label: string }[]
}) {
  return (
    <RadioGroup
      data-slot="segmented-control"
      className={cn(
        "inline-flex h-8 shrink-0 items-stretch rounded-lg bg-muted p-0.5",
        className
      )}
      {...props}
    >
      {items.map((item) => (
        <Radio.Root
          key={item.value}
          value={item.value}
          data-slot="segmented-control-item"
          className="inline-flex cursor-pointer items-center justify-center rounded-md border border-transparent px-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none select-none hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-card data-checked:text-foreground data-checked:shadow-sm dark:data-checked:bg-input forced-colors:data-checked:border-[Highlight]"
        >
          {item.label}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}

export { SegmentedControl }
