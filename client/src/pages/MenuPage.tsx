import { useDeferredValue, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Inbox, Pencil, Plus, Search, UtensilsCrossed } from 'lucide-react'
import { VegMark } from '@/components/VegMark'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { formatMoney } from '@/lib/format'
import {
  createCategory,
  createMenuItem,
  getCategories,
  getMenuItems,
  updateCategory,
  updateMenuItem,
  type CategoryInput,
  type MenuItemInput,
} from '@/lib/restaurant'
import type { Category, MenuItem } from '@/lib/types'

interface CategoryFormProps {
  category?: Category
  onClose: () => void
}

function CategoryForm({ category, onClose }: CategoryFormProps) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(category?.name ?? '')
  const [description, setDescription] = useState(category?.description ?? '')
  const [sortOrder, setSortOrder] = useState(category?.sortOrder ?? 0)
  const [active, setActive] = useState(category?.active ?? true)
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: CategoryInput) =>
      category ? updateCategory(category.id, input) : createCategory(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
      void queryClient.invalidateQueries({ queryKey: ['menu-items'] })
      onClose()
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError('Enter a category name')
      return
    }
    if (!Number.isFinite(sortOrder) || sortOrder < 0) {
      setError('Enter a valid sort order')
      return
    }
    mutation.mutate(
      {
        name: name.trim(),
        description: description.trim() || undefined,
        sortOrder,
        active,
      },
      {
        onError: (mutationError) => {
          setError(
            mutationError instanceof Error ? mutationError.message : 'Unable to save category',
          )
        },
      },
    )
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-1.5">
        <Label htmlFor="category-name">Name</Label>
        <Input
          id="category-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Starters"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="category-description">Description</Label>
        <Textarea
          id="category-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Small plates to begin"
          rows={2}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="category-order">Sort order</Label>
          <Input
            id="category-order"
            type="number"
            min={0}
            value={sortOrder}
            onChange={(event) => setSortOrder(Number(event.target.value))}
          />
        </div>
        <div className="flex items-end justify-between gap-3 pb-1">
          <Label htmlFor="category-active">Active</Label>
          <Switch
            id="category-active"
            checked={active}
            onCheckedChange={setActive}
          />
        </div>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving' : 'Save category'}
        </Button>
      </div>
    </form>
  )
}

interface MenuItemFormProps {
  item?: MenuItem
  categories: Category[]
  onClose: () => void
}

function MenuItemForm({ item, categories, onClose }: MenuItemFormProps) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(item?.name ?? '')
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? categories[0]?.id ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [price, setPrice] = useState(item ? String(item.pricePaise / 100) : '')
  const [isVeg, setIsVeg] = useState(item?.isVeg ?? true)
  const [available, setAvailable] = useState(item?.available ?? true)
  const [prepTimeMin, setPrepTimeMin] = useState(item?.prepTimeMin ?? 15)
  const [imageUrl, setImageUrl] = useState(item?.imageUrl ?? '')
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (input: MenuItemInput) =>
      item ? updateMenuItem(item.id, input) : createMenuItem(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['menu-items'] })
      onClose()
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const priceValue = Number(price)
    if (!name.trim()) {
      setError('Enter a dish name')
      return
    }
    if (!categoryId) {
      setError('Choose a category')
      return
    }
    if (!Number.isFinite(priceValue) || priceValue < 0) {
      setError('Enter a valid price')
      return
    }
    if (!Number.isFinite(prepTimeMin) || prepTimeMin < 0 || prepTimeMin > 240) {
      setError('Prep time must be between 0 and 240 minutes')
      return
    }

    mutation.mutate(
      {
        categoryId,
        name: name.trim(),
        description: description.trim() || undefined,
        pricePaise: Math.round(priceValue * 100),
        isVeg,
        available,
        prepTimeMin,
        imageUrl: imageUrl.trim() || undefined,
      },
      {
        onError: (mutationError) => {
          setError(
            mutationError instanceof Error ? mutationError.message : 'Unable to save dish',
          )
        },
      },
    )
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-1.5">
        <Label htmlFor="dish-name">Dish name</Label>
        <Input
          id="dish-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Paneer Tikka"
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select
            items={categories.map((category) => ({
              value: category.id,
              label: category.name,
            }))}
            value={categoryId}
            onValueChange={(value) => setCategoryId(String(value ?? ''))}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="dish-price">Price (Rs.)</Label>
          <Input
            id="dish-price"
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder="320"
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="dish-description">Description</Label>
        <Textarea
          id="dish-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Charred cottage cheese with mint chutney"
          rows={2}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="dish-prep">Prep time (minutes)</Label>
          <Input
            id="dish-prep"
            type="number"
            min={0}
            max={240}
            value={prepTimeMin}
            onChange={(event) => setPrepTimeMin(Number(event.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dish-image">Image URL</Label>
          <Input
            id="dish-image"
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            placeholder="https://"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-6 rounded-lg border border-border bg-muted/30 px-3 py-3">
        <div className="flex items-center gap-3">
          <Switch id="dish-veg" checked={isVeg} onCheckedChange={setIsVeg} />
          <Label htmlFor="dish-veg">Vegetarian</Label>
        </div>
        <div className="flex items-center gap-3">
          <Switch id="dish-available" checked={available} onCheckedChange={setAvailable} />
          <Label htmlFor="dish-available">Available</Label>
        </div>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Saving' : 'Save dish'}
        </Button>
      </div>
    </form>
  )
}

export function MenuPage() {
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [itemDialogOpen, setItemDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null)

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  })

  const menuQuery = useQuery({
    queryKey: ['menu-items', categoryFilter, deferredSearch],
    queryFn: () =>
      getMenuItems({
        categoryId: categoryFilter === 'all' ? undefined : categoryFilter,
        search: deferredSearch.trim() || undefined,
      }),
  })

  const categories = categoriesQuery.data ?? []
  const categoryById = new Map(categories.map((category) => [category.id, category]))
  const items = menuQuery.data ?? []

  function openNewCategory() {
    setEditingCategory(null)
    setCategoryDialogOpen(true)
  }

  function openEditCategory(category: Category) {
    setEditingCategory(category)
    setCategoryDialogOpen(true)
  }

  function openNewItem() {
    setEditingItem(null)
    setItemDialogOpen(true)
  }

  function openEditItem(item: MenuItem) {
    setEditingItem(item)
    setItemDialogOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-gold uppercase">
            Catalogue
          </p>
          <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight md:text-4xl">
            Menu
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organise categories, prices and availability for the floor and QR menu.
          </p>
        </div>
        <Button size="lg" onClick={openNewItem} disabled={categories.length === 0}>
          <Plus className="size-4" strokeWidth={1.5} />
          Add dish
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Categories</CardTitle>
              <CardDescription>Service order and visibility on the QR menu.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={openNewCategory}>
                <Plus className="size-4" strokeWidth={1.5} />
                Category
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {categoriesQuery.isLoading ? (
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-8 w-28 rounded-full" />
              ))}
            </div>
          ) : categoriesQuery.isError ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center">
              <p className="text-sm text-muted-foreground">Could not load categories.</p>
              <Button
                className="mt-3"
                size="sm"
                variant="outline"
                onClick={() => void categoriesQuery.refetch()}
              >
                Try again
              </Button>
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
              <Inbox className="mx-auto size-5 text-muted-foreground" strokeWidth={1.5} />
              <p className="mt-2 font-heading text-lg">No categories yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Create a category before adding dishes.
              </p>
              <Button className="mt-4" size="sm" variant="outline" onClick={openNewCategory}>
                <Plus className="size-4" strokeWidth={1.5} />
                Add category
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => openEditCategory(category)}
                  className="group inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-sm transition-colors hover:border-primary/30 hover:bg-muted"
                >
                  <span className="font-medium">{category.name}</span>
                  <span className="text-xs text-muted-foreground">{category.sortOrder}</span>
                  {!category.active ? (
                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                      Hidden
                    </Badge>
                  ) : null}
                  <Pencil
                    className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                    strokeWidth={1.5}
                  />
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Dishes</CardTitle>
              <CardDescription>{items.length} items in this view.</CardDescription>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  strokeWidth={1.5}
                />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search dishes"
                  className="w-full pl-8 sm:w-56"
                />
              </div>
              <Select
                items={[
                  { value: 'all', label: 'All categories' },
                  ...categories.map((category) => ({
                    value: category.id,
                    label: category.name,
                  })),
                ]}
                value={categoryFilter}
                onValueChange={(value) => setCategoryFilter(String(value ?? 'all'))}
              >
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {menuQuery.isLoading ? (
            <div className="space-y-2 px-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-11 w-full" />
              ))}
            </div>
          ) : menuQuery.isError ? (
            <div className="px-4 py-10 text-center text-sm text-muted-foreground">
              Could not load dishes. Please refresh.
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                <Inbox className="size-5 text-muted-foreground" strokeWidth={1.5} />
              </div>
              <p className="mt-3 font-heading text-lg">No dishes found</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Try a different search or add a dish to this category.
              </p>
              <Button className="mt-4" variant="outline" onClick={openNewItem}>
                <Plus className="size-4" strokeWidth={1.5} />
                Add dish
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Dish</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead>Prep</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-4 text-right">Edit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="pl-4 whitespace-normal">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-1">
                          <VegMark isVeg={item.isVeg} />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium">{item.name}</p>
                          {item.description ? (
                            <p className="line-clamp-1 text-xs text-muted-foreground">
                              {item.description}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {categoryById.get(item.categoryId)?.name ?? '—'}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatMoney(item.pricePaise)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.prepTimeMin} min
                    </TableCell>
                    <TableCell>
                      {item.available ? (
                        <Badge
                          variant="outline"
                          className="border-status-ready/30 bg-status-ready/10 text-status-ready"
                        >
                          Available
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Unavailable</Badge>
                      )}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditItem(item)}
                        aria-label={`Edit ${item.name}`}
                      >
                        <Pencil className="size-3.5" strokeWidth={1.5} />
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={categoryDialogOpen}
        onOpenChange={(open) => {
          setCategoryDialogOpen(open)
          if (!open) setEditingCategory(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingCategory ? 'Edit category' : 'New category'}</DialogTitle>
            <DialogDescription>
              Categories control how dishes are grouped on the QR menu.
            </DialogDescription>
          </DialogHeader>
          <CategoryForm
            key={editingCategory?.id ?? 'new'}
            category={editingCategory ?? undefined}
            onClose={() => setCategoryDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={itemDialogOpen}
        onOpenChange={(open) => {
          setItemDialogOpen(open)
          if (!open) setEditingItem(null)
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UtensilsCrossed className="size-4" strokeWidth={1.5} />
              {editingItem ? 'Edit dish' : 'New dish'}
            </DialogTitle>
            <DialogDescription>
              Prices are stored in paise; enter rupees here.
            </DialogDescription>
          </DialogHeader>
          <MenuItemForm
            key={editingItem?.id ?? 'new'}
            item={editingItem ?? undefined}
            categories={categories}
            onClose={() => setItemDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
